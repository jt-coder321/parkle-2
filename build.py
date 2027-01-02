# Builds index.html (the whole game in one file) and tests/game.js from the parts in src/.
# The block-mural scene data ships as a sibling file, murals.js (built from
# src/p_murals.js), which index.html loads ahead of the game script; the test
# assembly inlines it ahead of the floor code so tests/game.js is unchanged
# in shape. See src/p_murals.js for why the module can be absent at runtime.
import os
d=os.path.dirname(os.path.abspath(__file__)); S=lambda f:open(os.path.join(d,'src',f)).read()
murals=S('p_murals.js')
g1=S('p_game1.js').replace('/*@SOUND@*/',S('p_sound.js')+'\n'+S('p_music.js')).replace('/*@FORK@*/',S('p_fork.js')).replace('/*@ROUTE@*/',S('p_route.js')).replace('/*@RING@*/',S('p_ring.js')).replace('/*@ENDLESS@*/',S('p_endless.js'))
g2=S('p_game2.js').replace("'/*@WINBG@*/'",S('win-bg.b64')).replace("'/*@DESTBG@*/'",S('dest-bg.b64')).replace('/*@SHOP@*/',S('p_shop.js')).replace('/*@MECH@*/',S('p_mech.js'))
g3=S('p_game3.js').replace('/*@VEH@*/',S('p_veh.js')).replace('/*@3D@*/',S('p_3d.js')).replace('/*@FLOOR@*/',S('p_floor.js'))
g3t=S('p_game3.js').replace('/*@VEH@*/',S('p_veh.js')).replace('/*@3D@*/',S('p_3d.js')).replace('/*@FLOOR@*/',murals+'\n'+S('p_floor.js'))
head=S('p_head.html').replace('/*@TITLEBG@*/',''.join(S('title-bg.b64').split())).replace('/*@TITLELOOP@*/',''.join(S('title-loop.b64').split())).replace('/*@THREE@*/',open(os.path.join(d,'vendor','three.classic.js')).read())  # three.js r169 (MIT), see vendor/THREE-LICENSE
out=head+g1+g2+g3
import hashlib
code=hashlib.sha1(out.encode()).hexdigest()[:6];out=out.replace('@BUILDCODE@',code)
open(os.path.join(d,'version.json'),'w').write('{"build":"'+code+'"}\n')  # read by the game to offer a reload when a newer build is out
assert '/*@' not in out
open(os.path.join(d,'index.html'),'w').write(out)
open(os.path.join(d,'murals.js'),'w').write(murals)
outT=head+g1+g2+g3t
outT=outT.replace('@BUILDCODE@',code)
assert '/*@' not in outT
a=outT.index('\n{\n// ===== helpers')+1;b=outT.rindex('</script>')
open(os.path.join(d,'tests','game.js'),'w').write(outT[a:b])
print('built')
