import sys
from PIL import Image
out,w,cols,*f=sys.argv[1:];w=int(w);cols=int(cols);I=[Image.open(x).convert('RGB') for x in f];I=[i.resize((w,i.height*w//i.width)) for i in I];h=max(i.height for i in I)
S=Image.new('RGB',(cols*(w+6),((len(I)-1)//cols+1)*(h+6)))
for k,i in enumerate(I):S.paste(i,(k%cols*(w+6),k//cols*(h+6)))
S.save(out)
