# Records every line in lines.json that has no recording yet. Usage: gen.py <worker> <workers>
import json,sys,os,re,subprocess,time,numpy as np,onnxruntime as rt
from kokoro_onnx import Kokoro
w,n=int(sys.argv[1]),int(sys.argv[2]);out=sys.argv[3];os.makedirs(out,exist_ok=True)
from say import sounds
o=rt.SessionOptions();o.intra_op_num_threads=1
k=Kokoro.from_session(rt.InferenceSession('kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),'voices-v1.0.bin')
L=sorted(json.load(open('lines.json')).items());t0=time.time();c=0
for h,t in L[w::n]:
    p=f'{out}/{h}.mp3'
    if os.path.exists(p): continue
    a,r=k.create(sounds(t,k.tokenizer)[1],voice='af_heart',speed=1.0,is_phonemes=True)
    a=np.concatenate([np.zeros(int(r*.08),a.dtype),a,np.zeros(int(r*.15),a.dtype)])
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(r),'-ac','1','-i','-','-af','loudnorm=I=-16:TP=-1.5','-ar','24000','-c:a','libmp3lame','-b:a','40k','-f','mp3',p+'.tmp'],input=a.astype(np.float32).tobytes(),check=True);os.replace(p+'.tmp',p);c+=1
print('done',w,c,time.time()-t0)
