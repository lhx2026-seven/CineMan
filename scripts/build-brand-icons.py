"""Resize the approved logo without cropping, redrawing or changing its composition."""
from pathlib import Path
from PIL import Image
import hashlib,json
root=Path(__file__).resolve().parent.parent
folder=root/'assets/brand'
source=folder/'cineman-icon-approved.png'
im=Image.open(source).convert('RGB')
assert im.width==im.height
im.save(folder/'cineman-full.webp',lossless=True,method=6)
icon_source=folder/'cineman-icon-approved.png'
icon=Image.open(icon_source).convert('RGB')
assert icon.width==icon.height
for size in [16,32,48,180,192,512]:
 icon.resize((size,size),Image.Resampling.LANCZOS).save(folder/f'icon-{size}.png',optimize=True)
icon.save(folder/'favicon.ico',format='ICO',sizes=[(16,16),(32,32),(48,48)])
manifest={'source':'assets/brand/cineman-approved.png','sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'wordmarkViewport':{'x':100,'y':697,'width':1050,'height':212,'sourceWidth':1254,'sourceHeight':1254},'iconSource':'assets/brand/cineman-icon-approved.png','iconSha256':hashlib.sha256(icon_source.read_bytes()).hexdigest(),'icons':[16,32,48,180,192,512]}
(folder/'source.json').write_text(json.dumps(manifest,indent=2)+'\n')
print('Built six PNG icons, ICO and full-logo WebP from the approved wordmark and icon originals.')
