"""Generate web-only assets. Original source media is never overwritten."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json, shutil, subprocess
root=Path(__file__).resolve().parent.parent
assets=root/'assets'; out=root/'optimized'; out.mkdir(exist_ok=True); (out/'mandarin').mkdir(exist_ok=True)
metrics={}; mapping={}
scientific={'elevation.jpg','moon-height.jpg','relief.png','sand_03_nor_gl.jpg'}
def optimize_image(f):
    target=out/(f.stem+'.webp'); image=Image.open(f)
    # Keep geospatial height samples, coast data and normal-map channels exact.
    if f.name in scientific:
        image.save(target, format='WEBP',lossless=True,method=6)
    else:
        quality=88 if image.mode=='RGBA' else 84
        if f.name=='modis.jpg':quality=82
        image.save(target,format='WEBP',quality=quality,method=6,exact=True)
    if target.stat().st_size>=f.stat().st_size:
        target.unlink();target=out/f.name;shutil.copyfile(f,target)
    with Image.open(target) as result:
        assert result.size==image.size
        if f.name in scientific:
            assert image.convert('RGB').tobytes()==result.convert('RGB').tobytes()
    return f.name,target.name,f.stat().st_size,target.stat().st_size,image.size
images=sorted(p for p in assets.iterdir() if p.suffix in {'.jpg','.png'})
with ThreadPoolExecutor(max_workers=4) as pool:
    for n,target,old,new,size in pool.map(optimize_image,images):
        mapping[n]=target;metrics[n]={'before':old,'after':new,'dimensions':size};print(n,old,'->',new,flush=True)
# Solar overview needs a smaller version of Earth; the globe keeps the full-resolution original.
with Image.open(assets/'world.jpg') as im:
    im.resize((1536,768),Image.Resampling.LANCZOS).save(out/'world-solar.webp',format='WEBP',quality=86,method=6)
# Smaller planet previews for the overview only; full resolution is upgraded on focus.
preview_paths=['planet0','planet1','planet2','world','planet4','planet5','planet6','planet7','planet8','moon']
for name in preview_paths:
    with Image.open(assets/(name+'.jpg')) as im:
        im.resize((768,384),Image.Resampling.LANCZOS).save(out/('preview-'+name+'.webp'),format='WEBP',quality=83,method=6)
# Startup logo is only one tile from the large animal sprite atlas. Do not download the whole sheet for it.
with Image.open(assets/'wild.png') as im:
    w,h=im.size; im.crop((round(w*3/4),round(h*3/4),w,h)).save(out/'brand-s31.webp',format='WEBP',quality=90,method=6,exact=True)
def duration(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(p)],text=True).strip())
def optimize_voice(f):
    target=out/'mandarin'/f.name
    # Existing spoken narration only: retain 24 kHz mono MP3 compatibility at a smaller bitrate.
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(f),'-vn','-map_metadata','-1','-ac','1','-ar','24000','-c:a','libmp3lame','-b:a','40k',str(target)],check=True)
    if target.stat().st_size>=f.stat().st_size:shutil.copyfile(f,target)
    old_d,new_d=duration(f),duration(target);assert abs(old_d-new_d)<.13,(f.name,old_d,new_d)
    return f.name,f.stat().st_size,target.stat().st_size,round(old_d,3),round(new_d,3)
voices=sorted((assets/'mandarin').glob('*.mp3'))
with ThreadPoolExecutor(max_workers=6) as pool:
    voice_metrics=list(pool.map(optimize_voice,voices))
assert len(voices)==214
report={'imageMapping':mapping,'images':metrics,'voiceCount':len(voice_metrics),'voiceBefore':sum(x[1] for x in voice_metrics),'voiceAfter':sum(x[2] for x in voice_metrics),'voiceMaxDurationDifference':max(abs(x[3]-x[4]) for x in voice_metrics),'solarEarth':(out/'world-solar.webp').stat().st_size,'brandIcon':(out/'brand-s31.webp').stat().st_size}
(root/'optimized'/'manifest.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('Summary:',json.dumps({k:v for k,v in report.items() if k not in ('images','imageMapping')},ensure_ascii=False),flush=True)
