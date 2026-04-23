from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from .enums import EmotionTag, ParagraphType, TaskStatus


class Paragraph(BaseModel):
    id: str
    text: str
    type: ParagraphType
    character_id: Optional[str] = None
    emotion: EmotionTag = EmotionTag.NEUTRAL
    voice_id: str = "default"
    speed: float = Field(default=1.0, ge=0.8, le=1.2)
    pause_after_ms: int = 0
    status: TaskStatus = TaskStatus.QUEUED


class AudioAsset(BaseModel):
    id: str
    paragraph_id: str
    file_path: str
    mime_type: str = "audio/wav"
    duration_ms: int
    created_at: datetime = Field(default_factory=datetime.now)


class TaskQueue(BaseModel):
    id: str
    chapter_id: str
    status: TaskStatus = TaskStatus.QUEUED
    progress: int = Field(default=0, ge=0, le=100)
    error_message: Optional[str] = None
    created_at: datetime = Field(default_factory=datetime.now)


class SynthesisRequest(BaseModel):
    text: str
    voice_id: str = "default"
    speed: float = Field(default=1.0, ge=0.8, le=1.2)
    emotion: EmotionTag = EmotionTag.NEUTRAL
    use_streaming: bool = True


class AnalysisResult(BaseModel):
    paragraph_id: str
    type: ParagraphType
    character_id: Optional[str] = None
    emotion: EmotionTag = EmotionTag.NEUTRAL
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
