import io
p = 'src/player/Player.js'
s = io.open(p, encoding='utf-8').read()
o1 = "moving && this.sp > 1 && !this.blocking && this.lockMove <= 0;\n      if (canSprint) { sprinting = true; speed *= 1.55; this.sp = Math.max(0, this.sp - 11 * dt); this.spRegenDelay = 0.5; }"
n1 = "moving && !this.blocking && this.lockMove <= 0;\n      if (canSprint) { sprinting = true; speed *= 1.55; }"
o2 = "this.sp + (sprinting ? 0 : 16 * dt)"
n2 = "this.sp + 16 * dt"
assert o1 in s and o2 in s
s = s.replace(o1, n1).replace(o2, n2)
io.open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('patched')
