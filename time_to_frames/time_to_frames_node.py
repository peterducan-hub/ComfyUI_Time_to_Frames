"""
ComfyUI Custom Node: Time to Frames Calculator
Converte tempo (segundos, minutos, hh:mm:ss) + frame rate → número de frames.
"""


class TimeToFramesCalculator:

    CATEGORY = "utils/animation"
    FUNCTION = "calculate"
    RETURN_TYPES = ("INT", "FLOAT", "STRING", "INT", "FLOAT")
    RETURN_NAMES = ("frames", "frames_exact", "info", "frame_rate", "seconds")

    COMMON_FPS = [
        "23.976", "24", "25", "29.97", "30", "48", "50", "59.94", "60", "120"
    ]

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "time_input": ("FLOAT", {
                    "default": 5.0,
                    "min": 0.0,
                    "max": 86400.0,
                    "step": 0.001,
                    "display": "number",
                }),
                "time_unit": (["seconds", "minutes", "hh:mm:ss"], {
                    "default": "seconds",
                }),
                "frame_rate": (cls.COMMON_FPS, {
                    "default": "24",
                }),
                "frame_mode": (["normal", "ltx_video"], {
                    "default": "normal",
                }),
            },
            "optional": {
                "custom_fps": ("STRING", {
                    "default": "",
                    "placeholder": "Ex: 23.976  (vazio = usa preset)",
                    "multiline": False,
                }),
                "hms_string": ("STRING", {
                    "default": "",
                    "placeholder": "Ex: 00:01:30  ou  1:30  ou  90",
                    "multiline": False,
                }),
            }
        }

    @staticmethod
    def _parse_hms(hms: str) -> float:
        hms = hms.strip()
        parts = hms.split(":")
        try:
            if len(parts) == 1:
                return float(parts[0])
            elif len(parts) == 2:
                return int(parts[0]) * 60 + float(parts[1])
            elif len(parts) == 3:
                return int(parts[0]) * 3600 + int(parts[1]) * 60 + float(parts[2])
        except ValueError:
            pass
        return 0.0

    @staticmethod
    def _seconds_to_hms(seconds: float) -> str:
        h = int(seconds // 3600)
        m = int((seconds % 3600) // 60)
        s = seconds % 60
        if h > 0:
            return f"{h:02d}:{m:02d}:{s:06.3f}"
        return f"{m:02d}:{s:06.3f}"

    @staticmethod
    def _nearest_ltx_frames(frames_raw: int) -> int:
        """
        LTX Video exige frames = (n * 8) + 1.
        Encontra o valor válido mais próximo >= frames_raw.
        """
        # arredonda para cima para o próximo (n*8)+1
        n = (frames_raw - 1 + 7) // 8
        return n * 8 + 1

    def calculate(
        self,
        time_input: float,
        time_unit: str,
        frame_rate: str,
        frame_mode: str = "normal",
        custom_fps: str = "",
        hms_string: str = "",
    ) -> tuple:

        # Determina FPS
        try:
            _cfps = float(custom_fps.strip()) if custom_fps and custom_fps.strip() else 0.0
        except (ValueError, TypeError):
            _cfps = 0.0
        fps = _cfps if _cfps > 0 else float(frame_rate)

        # Determina segundos totais
        if time_unit == "hh:mm:ss" and hms_string.strip():
            total_seconds = self._parse_hms(hms_string)
        elif time_unit == "minutes":
            total_seconds = time_input * 60.0
        else:
            total_seconds = time_input

        # Calcula frames base
        frames_exact = total_seconds * fps
        frames_int   = round(frames_exact)

        mode_note = ""

        if frame_mode == "ltx_video":
            # LTX: frames = (n*8)+1, duração = (frames-1)/fps
            frames_int = self._nearest_ltx_frames(frames_int)
            actual_seconds = (frames_int - 1) / fps
            mode_note = (
                f"\n⚠️  LTX mode: (n×8)+1 → {frames_int} frames"
                f"\n   duração real: {actual_seconds:.4f}s"
            )
        
        hms = self._seconds_to_hms(total_seconds)
        info = (
            f"⏱ {total_seconds:.3f}s  ({hms})\n"
            f"🎬 {fps} fps  |  modo: {frame_mode}\n"
            f"🖼 {frames_int} frames  (exacto: {frames_exact:.4f})"
            f"{mode_note}"
        )

        print(f"[TimeToFrames] {info}")
        return (frames_int, frames_exact, info, int(round(fps)), total_seconds)


NODE_CLASS_MAPPINGS = {
    "TimeToFramesCalculator": TimeToFramesCalculator,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "TimeToFramesCalculator": "⏱ Tempo → Frames",
}
