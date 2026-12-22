# What belongs in the nine pictures

All pictures are PNG files. A cell is 40 by 40 pixels.

| Picture | Size | What is in it |
|---|---|---|
| tiles | exactly 640 by 440 | 16 by 11 cells, see below |
| speedpad, speedpadred, speedpadblue | 40 high, 80 or more wide, in steps of 40 | the last cell is the used pad, the ones before it are the moving one |
| portal, portalred, portalblue | the same | the same |
| splats | 240 high, in steps of 120 wide | splats of 120 pixels, red in the upper row and blue in the lower |
| gravitywell | exactly 40 by 40 | one tile |

## tiles.png

Columns and rows are counted from 0.

| Column, row | What |
|---|---|
| columns 0 to 11 | wall pieces of 20 pixels. Take `docs/template/tiles-start.png` or `tiles.png` of a pack as a pattern and paint over it |
| 12,0 and 13,0 | spike, gravity well (older place) |
| 14,0 and 15,0 | red ball, blue ball. The game turns the ball, so paint no shadow |
| 12,1 and 12,2 | bomb, used bomb |
| 13,1 to 15,1 | yellow, red and blue flag |
| 13,2 to 15,2 | the same flags when taken |
| 12,3 to 15,3 | gate: open, closed for all, red, blue. Not see-through |
| 12,4 to 12,7 | the four power-ups: grip, rolling bomb, the all-round one, top speed |
| 12,8 | the empty place of a used power-up |
| 13,4 to 15,4 and 13,5 | floor, red, blue and yellow team tile. Not see-through |
| 14,5 and 15,5 | red and blue end zone |
| 13,6 | button |
| columns 14 and 15, rows 6 to 8 | the loose flag of some event modes in yellow, red and blue: there, taken |
| columns 12 and 13, rows 9 and 10 | the big ball, 80 by 80 |

The host of the pictures must send `Access-Control-Allow-Origin: *`, or the game's page cannot read them.
