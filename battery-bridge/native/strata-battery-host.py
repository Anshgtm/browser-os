import ctypes
import json
import struct
import sys
import threading
import time

class SYSTEM_POWER_STATUS(ctypes.Structure):
    _fields_ = [
        ('ACLineStatus', ctypes.c_ubyte),
        ('BatteryFlag', ctypes.c_ubyte),
        ('BatteryLifePercent', ctypes.c_ubyte),
        ('SystemStatusFlag', ctypes.c_ubyte),
        ('BatteryLifeTime', ctypes.c_ulong),
        ('BatteryFullLifeTime', ctypes.c_ulong),
    ]

def read_battery():
    status = SYSTEM_POWER_STATUS()
    if not ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(status)):
        return None
    if status.BatteryLifePercent > 100:
        return None
    return {
        'type': 'battery',
        'level': status.BatteryLifePercent,
        'charging': status.ACLineStatus == 1,
    }

def write_message(payload):
    encoded = json.dumps(payload, separators=(',', ':')).encode('utf-8')
    sys.stdout.buffer.write(struct.pack('<I', len(encoded)))
    sys.stdout.buffer.write(encoded)
    sys.stdout.buffer.flush()

def poll_battery(stop):
    previous = None
    reported_unavailable = False
    while not stop.is_set():
        value = read_battery()
        if value is not None and value != previous:
            write_message(value)
            previous = value
            reported_unavailable = False
        elif value is None and not reported_unavailable:
            write_message({'type': 'unavailable', 'error': 'Windows did not report a battery'})
            reported_unavailable = True
        stop.wait(5)

stop = threading.Event()
thread = None
while True:
    raw_length = sys.stdin.buffer.read(4)
    if len(raw_length) != 4:
        break
    length = struct.unpack('<I', raw_length)[0]
    if length > 1024 * 1024:
        break
    raw_message = sys.stdin.buffer.read(length)
    if len(raw_message) != length:
        break
    try:
        command = json.loads(raw_message.decode('utf-8'))
    except Exception:
        continue
    if command.get('type') == 'start' and thread is None:
        thread = threading.Thread(target=poll_battery, args=(stop,), daemon=True)
        thread.start()
    elif command.get('type') == 'stop':
        break
stop.set()
