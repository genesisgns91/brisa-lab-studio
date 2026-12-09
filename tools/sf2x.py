import struct, sys, os, wave
def chunks(b, off, end):
    while off < end:
        cid = b[off:off+4]; sz = struct.unpack('<I', b[off+4:off+8])[0]
        yield cid, off+8, sz
        off += 8 + sz + (sz & 1)
def extract(path, outdir):
    b = open(path, 'rb').read()
    smpl = shdr = None
    for cid, o, sz in chunks(b, 12, len(b)):
        if cid == b'LIST':
            typ = b[o:o+4]
            for c2, o2, s2 in chunks(b, o+4, o+sz):
                if c2 == b'smpl': smpl = (o2, s2)
                if c2 == b'shdr': shdr = (o2, s2)
    os.makedirs(outdir, exist_ok=True)
    n = shdr[1] // 46
    out = []
    for i in range(n - 1):
        r = b[shdr[0]+i*46: shdr[0]+(i+1)*46]
        name = r[:20].split(b'\0')[0].decode('latin1').strip()
        st, en, ls, le, sr = struct.unpack('<5I', r[20:40]); pitch, corr, link, typ = struct.unpack('<BbHH', r[40:46])
        if typ & 0x8000 or en <= st: continue
        data = b[smpl[0] + st*2: smpl[0] + en*2]
        fn = f'{i:03d}_p{pitch:03d}_{name.replace("/", "_").replace(" ", "_")}.wav'
        w = wave.open(os.path.join(outdir, fn), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(data); w.close()
        out.append((fn, pitch, sr, (en-st)/sr, typ))
    return out
if __name__ == '__main__':
    for fn, p, sr, d, t in extract(sys.argv[1], sys.argv[2]): print(fn, p, sr, round(d, 2), t)
