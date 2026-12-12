
import os
import tkinter as tk
from tkinter import filedialog, messagebox
from PIL import Image, ImageSequence, UnidentifiedImageError


def convert_images_to_webp(folder):
    converted = 0
    failed = 0
    skipped = 0

    for root, dirs, files in os.walk(folder):
        for filename in files:

            file_path = os.path.join(root, filename)

            # Skip existing WebP files
            if filename.lower().endswith(".webp"):
                skipped += 1
                continue

            try:
                # Try opening the file as an image regardless of extension
                with Image.open(file_path) as img:

                    output_path = os.path.splitext(file_path)[0] + ".webp"

                    # Avoid overwriting an existing WebP file
                    if os.path.exists(output_path):
                        print(f"SKIPPED (WebP already exists): {filename}")
                        skipped += 1
                        continue

                    # Convert first frame for animated images
                    if getattr(img, "is_animated", False):
                        img.seek(0)

                    # Handle transparency and color modes
                    if img.mode not in ("RGB", "RGBA"):
                        if "A" in img.getbands():
                            img = img.convert("RGBA")
                        else:
                            img = img.convert("RGB")

                    # Save WebP
                    img.save(
                        output_path,
                        "WEBP",
                        quality=90,
                        method=6
                    )

                # Delete original only after successful conversion
                os.remove(file_path)

                converted += 1
                print(f"CONVERTED: {filename}")

            except (UnidentifiedImageError, OSError, ValueError):
                failed += 1
                print(f"FAILED: {filename}")

    return converted, failed, skipped


def main():
    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)

    folder = filedialog.askdirectory(
        title="Select Folder to Convert Images to WebP"
    )

    if not folder:
        return

    confirm = messagebox.askyesno(
        "Confirm Conversion",
        "This will convert all supported images inside:\n\n"
        f"{folder}\n\n"
        "Original images will be deleted after successful conversion.\n\n"
        "Do you want to continue?"
    )

    if not confirm:
        return

    converted, failed, skipped = convert_images_to_webp(folder)

    messagebox.showinfo(
        "Conversion Complete",
        f"Conversion completed!\n\n"
        f"Successfully converted: {converted}\n"
        f"Failed: {failed}\n"
        f"Skipped: {skipped}"
    )


if __name__ == "__main__":
    main()
