from enum import Enum


class EmotionTag(str, Enum):
    NEUTRAL = "neutral"
    HAPPY = "happy"
    SAD = "sad"
    ANGRY = "angry"
    TENSE = "tense"


class ParagraphType(str, Enum):
    NARRATION = "narration"
    DIALOGUE = "dialogue"
    UNKNOWN_DIALOGUE = "unknown_dialogue"


class TaskStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    PAUSED = "paused"
    DONE = "done"
    FAILED = "failed"
