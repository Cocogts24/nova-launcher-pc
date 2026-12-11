# Assemblage final : coupe (keep.json) -> cut.mkv -> mesure loudnorm -> vidéo finale avec cartons, fondus, son normalisé.
# Usage : python assemble.py <dossier> <source.mp4> <cartons_dir> <sortie_sans_st.mp4> [<srt_cut> <sortie_avec_st.mp4>]
import json, subprocess, sys, os, re
D, SRC, CARDS, OUT = sys.argv[1:5]
SRT, OUT2 = (sys.argv[5], sys.argv[6]) if len(sys.argv) > 6 else (None, None)
FF = os.path.join(D, '..', 'ffm', 'node_modules', '@ffmpeg-installer', 'win32-x64', 'ffmpeg.exe')
keep = json.load(open(os.path.join(D, 'keep.json')))
cutdur = sum(b - a for a, b in keep)
expr = '+'.join(f"between(t,{a},{b})" for a, b in keep)
INTRO, OUTRO, FREEZE = 4.5, 7.0, 1.6

def run(args, log):
    with open(os.path.join(D, log), 'w', encoding='utf-8', errors='replace') as f:
        r = subprocess.run([FF, '-hide_banner', '-y'] + args, stdout=f, stderr=subprocess.STDOUT)
    if r.returncode: raise SystemExit(f"ffmpeg a échoué ({log})")

# 1) coupe : vidéo quasi sans perte 720p, son brut + passe-haut
cut = os.path.join(D, 'cut.mkv')
if not os.path.exists(cut):
    # une entrée par passage (-ss/-t exacts) puis concat : image et son restent calés à chaque passage, sans cumul
    args = []
    for a, b in keep: args += ['-ss', f'{a:.3f}', '-t', f'{b-a:.3f}', '-i', SRC]
    chain = ''.join(f'[{i}:v][{i}:a]' for i in range(len(keep)))
    run(args + ['-filter_complex', f"{chain}concat=n={len(keep)}:v=1:a=1[v0][a0];[v0]fps=30[v];[a0]highpass=f=80,aresample=48000[a]",
         '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-c:a', 'pcm_s16le', cut], 'log-cut.txt')
last = os.path.join(D, 'last.png')
run(['-sseof', '-0.1', '-i', cut, '-frames:v', '1', '-update', '1', last], 'log-last.txt')
print(f"coupe : {cutdur:.1f} s", flush=True)

# 2) mesure loudnorm (deux passes)
with open(os.path.join(D, 'log-loud.txt'), 'w', encoding='utf-8', errors='replace') as f:
    subprocess.run([FF, '-hide_banner', '-i', cut, '-vn', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], stdout=f, stderr=subprocess.STDOUT)
txt = open(os.path.join(D, 'log-loud.txt'), encoding='utf-8', errors='replace').read()
m = json.loads(txt[txt.rindex('{'):txt.rindex('}') + 1])
gain = -16.0 - float(m['input_i'])
ln = f"volume={gain:.2f}dB,alimiter=limit=0.84:level=0:attack=5:release=60"
print(f"mesure : I={m['input_i']} LUFS, TP={m['input_tp']}, LRA={m['input_lra']} -> gain {gain:.1f} dB + limiteur -1.5 dBTP", flush=True)

# 3) assemblage
def final(out, srt):
    sub = (f",subtitles='{srt}':force_style='FontName=Segoe UI,FontSize=17,Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&HA0000000,BorderStyle=1,Outline=2,Shadow=0,MarginV=36'") if srt else ''
    fc = (
        f"[0:v]scale=1920:1080,setsar=1,fps=30,format=yuv420p,fade=t=in:d=0.7,fade=t=out:st={INTRO-0.7}:d=0.7[vi];"
        f"[1:v]scale=1920:1080:flags=lanczos,setsar=1,fps=30,format=yuv420p{sub},fade=t=in:d=0.5[vm];"
        f"[2:v]scale=1920:1080:flags=lanczos,setsar=1,fps=30,format=yuv420p,fade=t=out:st={FREEZE-0.9}:d=0.9[vf];"
        f"[3:v]scale=1920:1080,setsar=1,fps=30,format=yuv420p,fade=t=in:d=0.7,fade=t=out:st={OUTRO-1.0}:d=1.0[vo];"
        f"[4:a]atrim=0:{INTRO},asetpts=PTS-STARTPTS[ai];"
        f"[1:a]{ln},aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,afade=t=in:d=0.3,afade=t=out:st={cutdur-0.12:.2f}:d=0.12[am];"
        f"[5:a]atrim=0:{FREEZE},asetpts=PTS-STARTPTS[af];"
        f"[6:a]atrim=0:{OUTRO},asetpts=PTS-STARTPTS[ao];"
        f"[vi][ai][vm][am][vf][af][vo][ao]concat=n=4:v=1:a=1[v][a]")
    run(['-loop', '1', '-framerate', '30', '-t', str(INTRO), '-i', os.path.join(CARDS, 'carton-intro.png'),
         '-i', cut,
         '-loop', '1', '-framerate', '30', '-t', str(FREEZE), '-i', last,
         '-loop', '1', '-framerate', '30', '-t', str(OUTRO), '-i', os.path.join(CARDS, 'carton-outro.png'),
         '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
         '-filter_complex', fc, '-map', '[v]', '-map', '[a]',
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
         '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], 'log-final' + ('-st' if srt else '') + '.txt')
    print(f"écrit : {out}", flush=True)

final(OUT, None)
if SRT: final(OUT2, SRT.replace('\\', '/').replace(':', '\\:'))
json.dump({'cutdur': cutdur, 'intro': INTRO, 'outro': OUTRO, 'freeze': FREEZE, 'loudnorm': m}, open(os.path.join(D, 'final-info.json'), 'w'))
