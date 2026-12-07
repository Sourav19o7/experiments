def _unavailable(*args, **kwargs):
    raise OSError("Windows COM is not available on macOS")


GetActiveObject = Dispatch = VARIANT = _unavailable
