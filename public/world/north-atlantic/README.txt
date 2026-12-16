NORTH ATLANTIC WINTER PACK - REALISTIC
=======================================

Thanks for downloading! A winter cabin in the North Atlantic woods: a log cabin you can go
into, its fireplace, furniture and woodshed, a campfire, firewood and tools, snowy spruces,
pines, oaks and tuckamore, deadwood, and modular snow ground with a frozen pond, in the
realistic style. It also comes in a stylized style, matching piece for piece (same names,
sizes and origins), so you can swap one for the other. It's the second pack of the North
Atlantic set, after the North Atlantic Dock Pack. The third and last, the Whalebone Armory
(whale-bone weapons, free like this one), drops on Sunday 13 December 2026, and a free 2D pack
follows on Christmas Eve, 24 December 2026.

Licence: see LICENSE.txt, the Cor-sys Licensing Agreement (free, commercial use allowed, don't resell or re-share the assets).


WHAT'S IN THIS ZIP
------------------
  FBX/Mid, FBX/Low   models as FBX (Unity, Unreal, Blender, most other tools)
  GLB/Mid, GLB/Low   models as glTF binary, textures inside (Godot, Blender, three.js, web viewers)
  Textures/          the PNG textures the FBX files (and the .blend) use
  Blender/           NorthAtlanticWinter_Realistic.blend: every piece, Mid and Low, materials set up,
                     each marked as an asset (keep it beside Textures/: it reads the PNGs from there)

  Mid = the main version.  Low = fewer triangles and half-size textures, for mobile, far-away
  copies (LODs) or big scenes. Both tiers have the same pieces with the same names.

  Every model is in metres, sitting on the ground (Z/Y up as your engine expects). Props and
  trees have their origin on the ground, at the bottom centre or the foot of the trunk.
  Pieces that belong together share one origin: the cabin with its roof and drift, the
  fireplace with its fire, flames, crane and snow, the woodshed with its wood and drift, the
  campfire with its flames and tripod. Drop them at the same point and they fit. The cabin door's
  origin is on its hinge and the campfire pot's where it hangs; the _Assembled files hold each
  set put together, ready to place.

  The snow tiles are 4 m squares with their top edges at height 0, so any tile meets any other;
  the path tiles' paths cross their edges at the middle, so paths chain. The frozen pond's border
  is at height 0 too: it drops onto flat snow.


TEXTURES
--------
  Each model has its own set, named T_<Piece>_<Style>_<Tier>_<Map>.png:

  BaseColor            colour (sRGB). Has alpha on pieces with see-through parts.
  Normal_GL            normal map, OpenGL / Y+ (Unity, Godot, Blender)
  Normal_DX            normal map, DirectX / Y- (Unreal)
  ORM                  R = ambient occlusion (white: none baked), G = roughness, B = metallic
                       (linear, not sRGB) - Unreal, Godot, glTF
  MetallicSmoothness   R = metallic, A = smoothness - Unity's Standard / URP Lit
  Emissive             the light it gives off (sRGB), on the pieces that glow: flames, embers
                       and fires. Use it as the emission colour; the GLB and .blend carry its
                       strength too. In Unity or Unreal turn the emission up until the fire
                       reads as lit (HDR intensity about 2 to 5).

  Not every piece has a normal map: the stylized look is mostly flat-shaded on purpose.

  The trees' needles and twigs are cards: flat quads showing a cut-out picture of a spray of
  needles or snowy twigs. They share one texture per kind across all the trees, not one per
  tree: T_SpruceBranch_Realistic_BaseColor.png (the spruces and tuckamore),
  T_PineSpray_Realistic_BaseColor.png (the pines), T_OakTwigs_Realistic_BaseColor.png (the
  oaks), with their materials M_SpruceBranch_Realistic, M_PineSpray_Realistic and
  M_OakTwigs_Realistic: alpha-tested (clip at 0.5) and two-sided.

  Materials are named M_<Piece>_<Style>_<Tier>. A material ending _Glass is alpha-blended (the
  cabin's window glass). The realistic flames' material is
  alpha-blended too (see-through, 70% opaque) and glows.


USING IT IN YOUR ENGINE
-----------------------
  UNITY (Unity 6; tested in 6.3)
    Easiest: get the Unity package (URP or Built-in) from the download page instead of this
    zip. It has the prefabs, materials and colliders set up.
    By hand: drag FBX/ and Textures/ into Assets. For each material use BaseColor, Normal_GL
    (texture type: Normal map) and MetallicSmoothness (sRGB off, smoothness source: Metallic
    Alpha), and Emissive as the emission map where there is one. Card materials: Alpha
    Clipping on, threshold 0.5, Render Face: Both. _Glass and the realistic flames: Surface
    Type Transparent.

  GODOT 4
    Copy GLB/ into your project; it imports ready to use (materials, textures, see-through,
    glow).

  UNREAL ENGINE 5
    Import the FBX files (Convert Scene Unit on, Import Normals and Tangents). Import the
    textures and set: BaseColor sRGB; Normal_DX as Normalmap; ORM sRGB off (Masks). In the
    material: ORM.R -> Ambient Occlusion, ORM.G -> Roughness, ORM.B -> Metallic, Emissive ->
    Emissive Color (times a strength). Card materials: Blend Mode Masked, Two Sided, opacity
    mask from BaseColor alpha. _Glass and the realistic flames: Translucent.

  BLENDER (4.2 or newer)
    Open Blender/NorthAtlanticWinter_Realistic.blend: every piece set out in two rows, one
    collection per tier (Mid, Low). Or, in your own file: add the Blender folder as an asset
    library (Edit > Preferences > File Paths > Asset Libraries), then drag pieces in from the
    Asset Browser. Or import a GLB (File > Import > glTF 2.0): materials come in set up.


PIECES (triangles, Mid / Low)
-----------------------------
  SM_Cabin                       16348 /   6296   log cabin, open inside (floor, porch, steps, windows) (see-through)
  SM_Cabin_Roof                   1848 /    816   the cabin's roof, same origin as the cabin
  SM_Cabin_Door                    204 /    120   the cabin's door, origin on its hinge
  SM_Cabin_Drift                   284 /     92   snow drifted against the cabin, same origin
  SM_Fireplace                    4276 /   1646   fieldstone fireplace and chimney
  SM_Fireplace_Fire                786 /    306   its fire: andirons, logs and embers (glows)
  SM_Fireplace_Flames              348 /     88   its flames (glow) (see-through)
  SM_Fireplace_Crane               320 /    224   its iron pot crane
  SM_Fireplace_Snow                672 /    144   snow on its chimney crown
  SM_Bed_HayFur                   4103 /   1300   hay-and-fur bed
  SM_Stove                         588 /    216   wood stove
  SM_RockingChair                 1948 /    704   rocking chair
  SM_LeanTo                       2496 /   1016   lean-to woodshed
  SM_LeanTo_Wood                  5678 /   1689   its stacked firewood
  SM_LeanTo_Drift                  288 /     96   snow drifted against it
  SM_Campfire                     2230 /    790   cooking campfire: stone ring, logs, embers (glow), snow ring
  SM_Campfire_Flames               348 /     88   its flames (glow) (see-through)
  SM_Campfire_Tripod              1206 /    246   its tripod
  SM_Campfire_Pot                 1342 /    430   its pot, origin where it hangs
  SM_Campfire_Cold                2892 /   1056   a cold campfire under snow
  SM_Axe                           642 /    186   axe
  SM_SnowShovel                    976 /    312   snow shovel
  SM_Firewood_ChoppingBlock        718 /    250   chopping block
  SM_Firewood_ChoppingBlock_Axe   1360 /    436   chopping block with the axe in it
  SM_Firewood_Pile                3916 /   1132   woodpile
  SM_Firewood_Round                332 /    108   firewood, round
  SM_Firewood_Split_Half           412 /    108   firewood, half split
  SM_Firewood_Split_Quarter        252 /     60   firewood, quarter split
  SM_Firewood_Split_Wedge          188 /     44   firewood, wedge split
  SM_Spruce_S                     6960 /   2356   spruce, small (cut-out needle cards)
  SM_Spruce_M                    13128 /   4268   spruce, medium (cut-out needle cards)
  SM_Spruce_L                    14772 /   5416   spruce, large (cut-out needle cards)
  SM_Pine_M                       5726 /   2784   white pine, medium (cut-out needle cards)
  SM_Pine_L                       5053 /   2385   white pine, large (cut-out needle cards)
  SM_Oak_M                       13782 /   7801   snow-covered oak, medium (cut-out needle cards)
  SM_Oak_L                       20754 /  10231   snow-covered oak, large (cut-out needle cards)
  SM_Tuckamore_M                  3227 /   1619   tuckamore (wind-stunted spruce), medium (cut-out needle cards)
  SM_Tuckamore_L                  9905 /   5372   tuckamore, large (cut-out needle cards)
  SM_Dead_Windthrow               1596 /   1284   windthrown spruce with its root plate
  SM_Dead_Snapped                 1806 /   1382   snapped spruce
  SM_Dead_Snag                    1956 /   1250   standing dead snag
  SM_Dead_StumpCut                 420 /    272   cut stump
  SM_Dead_StumpBroken              246 /    162   broken stump
  SM_Dead_Log                      392 /    232   fallen log
  SM_SnowTile_Flat                 702 /    222   snow ground tile, 4 m, flat
  SM_SnowTile_Rolling              702 /    222   snow ground tile, 4 m, rolling
  SM_SnowTile_Path                 702 /    222   snow ground tile, 4 m, trodden path (straight)
  SM_SnowTile_PathCorner           702 /    222   snow ground tile, 4 m, trodden path (corner)
  SM_SnowDrift                     278 /     70   snow drift, 3 x 1.6 m
  SM_SnowBank                      194 /     56   shovelled snow bank, 4 m (banks chain end to end)
  SM_FrozenPond                   2732 /    762   frozen pond, 14 x 10 m, drops onto flat snow
  SM_Cabin_Assembled             18684 /   7324   cabin + roof + door + drift put together (see-through)
  SM_Fireplace_Assembled          6402 /   2408   the fireplace with fire, flames, crane and snow (see-through)
  SM_LeanTo_Assembled             8462 /   2801   woodshed + firewood + drift put together
  SM_Campfire_Assembled           5126 /   1554   the cooking campfire put together (see-through)

Made by Cor-sys with Blender. Questions or problems: leave a comment on the pack's page,
https://cor-sys.itch.io/north-atlantic-winter
