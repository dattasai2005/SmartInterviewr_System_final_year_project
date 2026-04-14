import edge_tts
import asyncio

async def test():
    try:
        communicate = edge_tts.Communicate('hello', 'en-US-AriaNeural', rate='-5%', pitch='+2Hz')
        await communicate.save('test.mp3')
        print("Success!")
    except Exception as e:
        print("Error:", e)

asyncio.run(test())
