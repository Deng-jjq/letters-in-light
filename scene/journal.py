"""Use the closed pose of the same diary that opens after the sixth camera."""
from binding import closed
from core import S

def build():
    return closed(S.render.resolution_y>S.render.resolution_x)

