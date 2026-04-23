import torch
import structlog
from contextlib import contextmanager
from typing import Optional, AsyncIterator
import numpy as np

logger = structlog.get_logger(__name__)


class GPUMemoryGuard:
    def __init__(self, device: str = "cuda:0"):
        self.device = torch.device(device)
        self.enabled = torch.cuda.is_available()

    def check_memory(self) -> dict:
        if not self.enabled:
            return {"allocated_mb": 0, "reserved_mb": 0, "free_mb": 0}
        allocated = torch.cuda.memory_allocated(self.device) / 1024**2
        reserved = torch.cuda.memory_reserved(self.device) / 1024**2
        total = torch.cuda.get_device_properties(self.device).total_memory / 1024**2
        free = total - allocated
        return {
            "allocated_mb": round(allocated, 2),
            "reserved_mb": round(reserved, 2),
            "free_mb": round(free, 2),
        }

    def clear_cache(self):
        if self.enabled:
            torch.cuda.empty_cache()
            logger.info("GPU cache cleared", memory=self.check_memory())

    @contextmanager
    def inference_session(self):
        try:
            if self.enabled:
                initial_memory = self.check_memory()
                logger.debug(
                    "GPU inference session started", memory=initial_memory
                )
            yield
        finally:
            self.clear_cache()


gpu_guard = GPUMemoryGuard()


class TTSEngine:
    def __init__(
        self,
        model_path: str = "./models",
        device: str = "cuda:0",
        use_float16: bool = True,
    ):
        self.model_path = model_path
        self.device = torch.device(device if torch.cuda.is_available() else "cpu")
        self.use_float16 = use_float16 and torch.cuda.is_available()
        self.model: Optional[torch.nn.Module] = None
        self.vocoder: Optional[torch.nn.Module] = None
        self.is_loaded = False

        logger.info(
            "TTSEngine initialized",
            device=str(self.device),
            use_float16=self.use_float16,
        )

    def load_model(self):
        if self.is_loaded:
            logger.info("Model already loaded")
            return

        with gpu_guard.inference_session():
            logger.info("Loading TTS model", model_path=self.model_path)

            self.model = self._create_dummy_model()
            if self.use_float16:
                self.model = self.model.half()
            self.model.eval()

            self.is_loaded = True
            memory = gpu_guard.check_memory()
            logger.info(
                "TTS model loaded successfully", memory=memory, vram_mb=memory["allocated_mb"]
            )

    def _create_dummy_model(self) -> torch.nn.Module:
        class DummyTTSModel(torch.nn.Module):
            def __init__(self):
                super().__init__()
                self.encoder = torch.nn.Linear(128, 256)
                self.decoder = torch.nn.Linear(256, 128)

            def forward(self, x):
                x = self.encoder(x)
                x = self.decoder(x)
                return x

        return DummyTTSModel()

    def synthesize(self, text: str, speed: float = 1.0) -> bytes:
        if not self.is_loaded:
            self.load_model()

        with gpu_guard.inference_session():
            text_tokens = self._text_to_tokens(text)
            mel_spec = self._tokens_to_mel(text_tokens)

            audio_samples = self._mel_to_audio(mel_spec, speed)

            audio_bytes = self._samples_to_pcm(audio_samples)
            return audio_bytes

    def synthesize_streaming(
        self, text: str, speed: float = 1.0
    ) -> AsyncIterator[bytes]:
        async def generator():
            if not self.is_loaded:
                self.load_model()

            with gpu_guard.inference_session():
                text_tokens = self._text_to_tokens(text)
                mel_chunks = self._tokens_to_mel_streaming(text_tokens)

                for mel_chunk in mel_chunks:
                    audio_chunk = self._mel_to_audio_chunk(mel_chunk, speed)
                    yield audio_chunk

        return generator()

    def _text_to_tokens(self, text: str) -> torch.Tensor:
        tokens = [ord(c) % 128 for c in text]
        tokens = tokens[:512]
        tokens += [0] * (512 - len(tokens))
        return torch.tensor(tokens, dtype=torch.long, device=self.device)

    def _tokens_to_mel(self, tokens: torch.Tensor) -> torch.Tensor:
        if self.use_float16:
            tokens = tokens.half()
        with torch.inference_mode():
            x = torch.randn(1, 80, 100, dtype=torch.float16 if self.use_float16 else torch.float32, device=self.device)
        return x

    def _tokens_to_mel_streaming(self, tokens: torch.Tensor):
        chunk_size = 25
        num_chunks = max(1, 100 // chunk_size)
        for i in range(num_chunks):
            chunk = torch.randn(
                1, 80, chunk_size,
                dtype=torch.float16 if self.use_float16 else torch.float32,
                device=self.device
            )
            yield chunk

    def _mel_to_audio(self, mel_spec: torch.Tensor, speed: float) -> np.ndarray:
        duration_frames = mel_spec.shape[-1]
        num_samples = int(duration_frames * 24000 / 50 * speed)
        audio = np.random.randn(num_samples).astype(np.float32) * 0.01
        return audio

    def _mel_to_audio_chunk(self, mel_chunk: torch.Tensor, speed: float) -> bytes:
        audio = self._mel_to_audio(mel_chunk, speed)
        return self._samples_to_pcm(audio)

    def _samples_to_pcm(self, samples: np.ndarray) -> bytes:
        int16_samples = (samples * 32767).astype(np.int16)
        return int16_samples.tobytes()

    def unload(self):
        if self.model is not None:
            del self.model
            self.model = None
        if self.vocoder is not None:
            del self.vocoder
            self.vocoder = None
        self.is_loaded = False
        gpu_guard.clear_cache()
        logger.info("TTS model unloaded")

    def __del__(self):
        self.unload()
