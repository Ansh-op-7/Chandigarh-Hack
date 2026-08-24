import hashlib
import cv2
from PIL import Image

def calculate_sha256(file_path: str) -> str:
    """Calculate SHA-256 hash of a file."""
    sha256_hash = hashlib.sha256()
    with open(file_path, "rb") as f:
        # Read in blocks of 64kb
        for byte_block in iter(lambda: f.read(65536), b""):
            sha256_hash.update(byte_block)
    return sha256_hash.hexdigest()

def calculate_dhash(image_path: str) -> str:
    """
    Calculate 64-bit Difference Hash (dHash) of an image.
    Resizes to 9x8 grayscale, compares adjacent pixels horizontally.
    """
    try:
        with Image.open(image_path) as img:
            # Convert to grayscale and resize to 9x8
            img = img.convert("L").resize((9, 8), Image.Resampling.BILINEAR)
            pixels = list(img.getdata())
            
            difference = []
            for row in range(8):
                for col in range(8):
                    pixel_left = pixels[row * 9 + col]
                    pixel_right = pixels[row * 9 + col + 1]
                    difference.append(pixel_left > pixel_right)
            
            # Convert boolean array to hex string
            decimal_value = 0
            hex_string = []
            for index, value in enumerate(difference):
                if value:
                    decimal_value += 2 ** (index % 8)
                if (index % 8) == 7:
                    hex_string.append(hex(decimal_value)[2:].zfill(2))
                    decimal_value = 0
                    
            return "".join(hex_string)
    except Exception as e:
        print(f"Error calculating dHash: {e}")
        return "0000000000000000"

def calculate_media_phash(file_path: str, media_type: str) -> str:
    """Calculate perceptual hash based on media type."""
    if media_type == "image":
        return calculate_dhash(file_path)
    elif media_type == "video":
        # Extract the middle frame of the video to calculate its dHash
        try:
            cap = cv2.VideoCapture(file_path)
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            middle_frame_idx = max(0, total_frames // 2)
            cap.set(cv2.CAP_PROP_POS_FRAMES, middle_frame_idx)
            
            ret, frame = cap.read()
            cap.release()
            
            if ret:
                # Save middle frame temporarily to calculate dHash
                temp_frame_path = file_path + "_temp_frame.jpg"
                cv2.imwrite(temp_frame_path, frame)
                phash = calculate_dhash(temp_frame_path)
                import os
                try:
                    os.remove(temp_frame_path)
                except:
                    pass
                return phash
        except Exception as e:
            print(f"Error extracting video frame for pHash: {e}")
            
    # Fallback to standard hash-based mock for audio/failures
    hasher = hashlib.md5()
    hasher.update(file_path.encode('utf-8'))
    return hasher.hexdigest()[:16]

def hamming_distance(hash1: str, hash2: str) -> int:
    """Calculate Hamming distance between two hex hashes."""
    if len(hash1) != len(hash2):
        return 99
    
    try:
        # Convert hex to binary strings
        bin1 = bin(int(hash1, 16))[2:].zfill(64)
        bin2 = bin(int(hash2, 16))[2:].zfill(64)
        return sum(c1 != c2 for c1, c2 in zip(bin1, bin2))
    except Exception:
        return 99

def calculate_similarity(hash1: str, hash2: str) -> float:
    """Return similarity score between 0.0 and 1.0."""
    dist = hamming_distance(hash1, hash2)
    # 64 comparisons max. 0 distance = 1.0 similarity.
    similarity = max(0.0, 1.0 - (dist / 64.0))
    return similarity
