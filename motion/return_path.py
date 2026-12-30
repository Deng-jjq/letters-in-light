"""Eye path from the white margin of no. 6, across the album, back to the window.
All distances are millimetres, angles in radians. No screen-space photo move.
"""
from track import v,Z,smooth,ease,lerp,shape
from math import cos,sin,pi,exp
import numpy as np

CLOSED=68
SPREAD=124
PAGES=(SPREAD,168,212,256)
LETTER=290
END=392
BOOK_X=210
BOOK_Y=-135
SIX_X=-69
SIX_Y=13
SIX_ANGLE=-.049
SIX_WIDTH=85
SIX_H=SIX_WIDTH*1293/1080
SIX_BORDER=18.
SIX_MARGIN=-(SIX_H+SIX_BORDER+5)*.5+SIX_BORDER/2
SIX_PAGE=9.36+2.14*3+.125
def journal_angle(tall):return -.095 if tall else -.121
def local(x,y,z,tall):
    a=journal_angle(tall)
    return v(x*cos(a)-y*sin(a)+BOOK_X,x*sin(a)+y*cos(a)+BOOK_Y,z)
def page_arc(f,start):
    # The fore-edge lifts slowly, arcs over the bound edge and lands softly.
    return smooth(start+1,start+43,f)
def print_pos(f):
    # The leading edge clears the camera body and levels off *outside*
    # the fore-edge. The sheet can then slip between leaf VI and the liner.
    into=ease(31,CLOSED-2,f)
    down=ease(4,36,f)
    return v(lerp(-212.,SIX_X,into)+6.4*down*(1-into),
             lerp(-46.+9*down,SIX_Y,into),
             SIX_PAGE+.52+174*(1-down)+.45*down*(1-into))
def print_angles(f,tall):
    u=ease(4,34,f)
    return v((1-u)*(.23+.075*sin(f*.128)),(1-u)*(.011+.078*sin(f*.146)),
             lerp(-journal_angle(tall)+.024-.091*sin(f*.146),SIX_ANGLE,u))
def view(f,tall=False):
    # Frame the moving sheet, then the closed book. The next gesture
    # slides our viewpoint over the spine as the board opens to the right.
    sheet=local(*print_pos(f),tall)
    axis=local(0 if not tall else -3,1 if not tall else 16,13,tall)
    closed=local(-70 if not tall else -67,0 if not tall else 5,29.8,tall)
    r=ease(14,CLOSED,f)
    j=ease(CLOSED,SPREAD,f)
    t=ease(PAGES[-1]-8,LETTER,f)
    tip=ease(LETTER,END-1,f)
    a=lerp(lerp(sheet,closed,r),axis,j)
    a=lerp(a,local(28,-2,11,tall) if not tall else local(65,-2,11,tall),t)
    a=lerp(a,v(86,37,95) if not tall else v(52,49,117),tip)
    distance=lerp(368 if not tall else 203,616 if not tall else 344,ease(5,CLOSED,f))
    distance=lerp(distance,644 if not tall else 516,j)
    roll=lerp(0.,.02,ease(6,CLOSED,f))
    roll=lerp(roll,-.05,j)
    roll=lerp(roll,-.098,t)
    az=lerp(.024,.098,ease(0,SPREAD,f))
    pitch=lerp(.24,.39 if not tall else .56,r)
    pitch=lerp(pitch,.232 if not tall else .586,j)
    distance=lerp(distance,552 if not tall else 237,t)
    pitch=lerp(pitch,.153 if not tall else .285,t)
    roll=lerp(roll,0.,tip)
    az=lerp(az,.144 if not tall else .239,tip)
    pitch=lerp(pitch,1.333 if not tall else 1.253,tip)
    distance=lerp(distance,712 if not tall else 491,tip)
    # Make a genuine arc around the subject so the camera never crosses
    # the desk, book, or wall. Keep roll continuous through the vertical.
    z=v(sin(az)*sin(pitch),-cos(az)*sin(pitch),cos(pitch))
    xr=v(cos(az),sin(az),0)
    yr=np.cross(z,xr)
    theta=roll-az*(1-tip)
    x=xr*cos(theta)+yr*sin(theta)
    y=np.cross(z,x)
    rotation=np.array((x,y,z)).T
    c=a+z*distance
    focus=distance
    n=shape([(0,7.2,0),(23,6.3,0),(42,9.6,.22),(68,11,0),(124,13,0),(258,13,0),(290,14,0),(351,6,-.15),(392,4.6,0)],f)
    # Follow the elevation of the flipping page through its arc.
    focus-=(65 if not tall else 49)*sin(pi*smooth(CLOSED,SPREAD,f))
    for start in PAGES[:-1]:
        turn=page_arc(f,start)
        focus-=(63 if not tall else 43)*sin(pi*turn)
    return c,rotation,focus,n,48,0.,0.,0.

