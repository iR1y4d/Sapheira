
import os
import sys
import tkinter as tk
from tkinter import filedialog, messagebox

from PIL import Image, ImageOps, ImageSequence
from rembg import remove, new_session


# ==========================================
# SETTINGS
# ==========================================

MODEL_NAME = "birefnet-general"

OUTPUT_FOLDER_NAME = "output_webp"

WEBP_QUALITY = 95

USE_ALPHA_MATTING = True

FOREGROUND_THRESHOLD = 240
BACKGROUND_THRESHOLD = 10
ERODE_SIZE = 10


# ==========================================
# TKINTER
# ==========================================

def create_tk_root():
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    return root


def select_folder(root):
    return filedialog.askdirectory(
        parent=root,
        title="Select Main Folder"
    )


# ==========================================
# SCAN ALL IMAGE FORMATS
# ==========================================

def scan_images(folder, output_folder):

    image_files = []

    out_abs = os.path.abspath(output_folder)

    for current_folder, dirs, files in os.walk(folder):

        dirs[:] = [
            d for d in dirs
            if os.path.abspath(
                os.path.join(current_folder, d)
            ) != out_abs
        ]

        for filename in sorted(files):

            input_path = os.path.join(
                current_folder,
                filename
            )

            try:
                with Image.open(input_path) as img:
                    img.verify()

                image_files.append(input_path)

            except Exception:
                continue

    return image_files


# ==========================================
# UNIQUE OUTPUT NAMES
# ==========================================

def unique_output_path(save_folder, stem, used_paths):

    candidate = os.path.join(
        save_folder,
        f"{stem}.webp"
    )

    counter = 1

    while os.path.normcase(candidate) in used_paths:

        candidate = os.path.join(
            save_folder,
            f"{stem}_{counter}.webp"
        )

        counter += 1

    used_paths.add(os.path.normcase(candidate))

    return candidate


# ==========================================
# BACKGROUND REMOVAL
# ==========================================

def remove_bg_from_image(img, session):

    # Correct EXIF orientation
    img = ImageOps.exif_transpose(img)

    # Convert to RGBA
    img = img.convert("RGBA")

    # Remove background using BiRefNet
    result = remove(
        img,
        session=session,
        alpha_matting=USE_ALPHA_MATTING,
        alpha_matting_foreground_threshold=FOREGROUND_THRESHOLD,
        alpha_matting_background_threshold=BACKGROUND_THRESHOLD,
        alpha_matting_erode_size=ERODE_SIZE
    )

    if not isinstance(result, Image.Image):
        result = Image.fromarray(result)

    return result.convert("RGBA")


# ==========================================
# SAVE STATIC IMAGE
# ==========================================

def save_static_image(img, output_path, session):

    result = remove_bg_from_image(
        img,
        session
    )

    result.save(
        output_path,
        "WEBP",
        quality=WEBP_QUALITY,
        method=6
    )


# ==========================================
# SAVE ANIMATED IMAGE
# ==========================================

def save_animated_image(img, output_path, session):

    frames = []
    durations = []

    for frame in ImageSequence.Iterator(img):

        durations.append(
            frame.info.get("duration", 100)
        )

        processed = remove_bg_from_image(
            frame.copy(),
            session
        )

        frames.append(processed)

    if not frames:
        raise ValueError("No animation frames found")

    frames[0].save(
        output_path,
        "WEBP",
        save_all=True,
        append_images=frames[1:],
        duration=durations,
        loop=img.info.get("loop", 0),
        quality=WEBP_QUALITY,
        method=6
    )


# ==========================================
# MAIN PROCESS
# ==========================================

def process_images(folder=None):

    root = None
    interactive = folder is None

    try:

        if interactive:

            root = create_tk_root()

            folder = select_folder(root)

        if not folder or not os.path.isdir(folder):
            return

        folder = os.path.abspath(folder)

        output_folder = os.path.join(
            folder,
            OUTPUT_FOLDER_NAME
        )

        print("\n================================")
        print("SCANNING IMAGES")
        print("================================")

        image_files = scan_images(
            folder,
            output_folder
        )

        total = len(image_files)

        print(f"Found {total} image(s).")

        if total == 0:

            if interactive:
                messagebox.showinfo(
                    "No Images",
                    "No valid images found.",
                    parent=root
                )

            return

        os.makedirs(
            output_folder,
            exist_ok=True
        )

        # Load AI model once
        print("\nLoading BiRefNet model...")

        session = new_session(
            MODEL_NAME,
            providers=["CPUExecutionProvider"]
        )

        print("Model loaded successfully!")

        success = 0
        failed = 0

        used_paths = set()

        # Process every image
        for index, input_path in enumerate(
            image_files,
            1
        ):

            filename = os.path.basename(
                input_path
            )

            current_folder = os.path.dirname(
                input_path
            )

            relative_folder = os.path.relpath(
                current_folder,
                folder
            )

            save_folder = os.path.normpath(
                os.path.join(
                    output_folder,
                    relative_folder
                )
            )

            os.makedirs(
                save_folder,
                exist_ok=True
            )

            stem = os.path.splitext(
                filename
            )[0]

            output_path = unique_output_path(
                save_folder,
                stem,
                used_paths
            )

            try:

                print(
                    f"\n[{index}/{total}] Processing: {filename}"
                )

                with Image.open(input_path) as img:

                    is_animated = (
                        getattr(img, "is_animated", False)
                        and getattr(img, "n_frames", 1) > 1
                    )

                    if is_animated:

                        save_animated_image(
                            img,
                            output_path,
                            session
                        )

                    else:

                        save_static_image(
                            img,
                            output_path,
                            session
                        )

                success += 1

                print(f"SUCCESS: {output_path}")

            except Exception as e:

                failed += 1

                print(
                    f"FAILED: {filename}\nError: {e}"
                )

        # Summary
        summary = (
            "PROCESSING COMPLETED!\n\n"
            f"Total images: {total}\n"
            f"Successful: {success}\n"
            f"Failed: {failed}\n\n"
            f"Output folder:\n{output_folder}"
        )

        print("\n================================")
        print(summary)
        print("================================")

        if interactive:

            messagebox.showinfo(
                "Completed",
                summary,
                parent=root
            )

    except Exception as e:

        print(f"\nERROR: {e}")

        if interactive and root:

            messagebox.showerror(
                "Error",
                str(e),
                parent=root
            )

    finally:

        if root is not None:

            try:
                root.destroy()
            except Exception:
                pass


# ==========================================
# ENTRY POINT
# ==========================================

if __name__ == "__main__":

    cli_folder = (
        sys.argv[1]
        if len(sys.argv) > 1
        else None
    )

    process_images(cli_folder)
