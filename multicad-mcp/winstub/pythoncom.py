VT_ARRAY, VT_R8, VT_DISPATCH, VT_VARIANT, VT_I2 = 0x2000, 5, 9, 12, 2


def _unavailable(*args, **kwargs):
    raise OSError("Windows COM is not available on macOS")


CoInitialize = CoUninitialize = PumpWaitingMessages = _unavailable
