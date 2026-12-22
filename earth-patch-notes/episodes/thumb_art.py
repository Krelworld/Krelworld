"""Key art for the thumbnails (PixelLab, cached)."""
import sys; from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
P = 'Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, bold readable shapes, no text, no lettering, no UI. '
def job(ep, desc, ref):
    st = Image.open(HERE / '01-sweden/assets/raw' / ref).convert('RGB')
    return (HERE / ep, 'thumb', 'generate-image-v2', dict(description=P + desc, image_size=dict(width=360, height=640), no_background=False), {'style_image': st})
JOBS = [
    job('01-sweden', 'Vertical frame, dramatic high three-quarter view of a dark city street before dawn, 1967. One glossy red 1960s saloon car is large in the centre of the frame, steering diagonally across the dashed yellow centre line from the left lane to the right lane, headlights blazing towards the viewer. One mint green 1960s taxi further back crosses the opposite way. Long warm light beams on dark blue asphalt, brick town houses either side. The top third of the frame is plain dark empty night sky.', 'rear_road_00.png'),
    job('02-samoa', 'Vertical frame, close view of one Samoan adult with dark curly ruffled hair in a plain white t-shirt, just woken up, head and shoulders large in the lower half, wide shocked eyes and open mouth, both hands on the head, facing the viewer. Bright tropical morning light from a louvre window with palms at the side, wooden wall behind. The top half of the frame is plain empty dark wooden wall.', 'kitchen_00.png'),
]
if __name__ == '__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda j: pixel.make(*j), JOBS))
    print('PixelLab balance $%.2f' % pixel.balance())
