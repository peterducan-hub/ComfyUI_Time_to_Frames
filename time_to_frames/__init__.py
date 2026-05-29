"""
ComfyUI Custom Node: Tempo → Frames Calculator
----------------------------------------------
Instalação:
  1. Copia esta pasta para: ComfyUI/custom_nodes/time_to_frames/
  2. Reinicia o ComfyUI.
  3. O node aparece em: Add Node → utils/animation → ⏱ Tempo → Frames
"""

from .time_to_frames_node import NODE_CLASS_MAPPINGS, NODE_DISPLAY_NAME_MAPPINGS

WEB_DIRECTORY = "./js"

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS", "WEB_DIRECTORY"]
