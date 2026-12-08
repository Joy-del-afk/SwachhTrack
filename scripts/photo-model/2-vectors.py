"""Step 2. Runs MobileNetV3 on every photo, in the same browser engine the app uses."""
import asyncio,os,numpy as np
from playwright.async_api import async_playwright
m='mobilenet_v3_large'
async def main():
    fs=sorted(os.listdir('img'))
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(); await pg.goto('http://localhost:8123/2-vectors.html'); await pg.wait_for_function('window.ready'); await pg.evaluate('m=>setup(m)',f'/{m}.tflite')
        out=[]
        for i in range(0,len(fs),50): out+=await pg.evaluate('l=>run(l)',fs[i:i+50])
        np.savez_compressed('vectors.npz',x=np.array(out,dtype=np.float32),f=np.array(fs)); print(m,np.array(out).shape); await b.close()
asyncio.run(main())
