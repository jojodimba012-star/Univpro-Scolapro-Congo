import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Download,
  Film,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {LOGO_FULL_URL} from '../data/seedData';

/**
 * Fichier vidéo publicitaire 9:16 (30 secondes, H.264 + musique africaine AAC)
 * situé dans `public/assets/presentation-univpro.mp4`.
 */
export const PROMO_VIDEO_URL = '/assets/presentation-univpro.mp4';

interface VoiceoverCue {
  id: number;
  start: number;
  end: number;
  text: string;
}

const VOICEOVER_CUES: VoiceoverCue[] = [
  {
    id: 1,
    start: 0,
    end: 8,
    text: 'UnivPro ScolaPro, la gestion scolaire devient facile !',
  },
  {
    id: 2,
    start: 8,
    end: 16,
    text: 'Inscriptions, frais, notes, bulletins, tout en un seul clic !',
  },
  {
    id: 3,
    start: 16,
    end: 24,
    text: 'Pour les écoles, préscolaires, instituts et universités !',
  },
  {
    id: 4,
    start: 24,
    end: 30,
    text: "UnivPro ScolaPro, votre école moderne et organisée. Contactez-nous aujourd'hui !",
  },
];

interface PromoVideoSectionProps {
  onSubscribe: () => void;
}

export const PromoVideoSection: React.FC<PromoVideoSectionProps> = ({
  onSubscribe,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastCueRef = useRef<number | null>(null);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakCue = useCallback(
    (cue: VoiceoverCue) => {
      if (
        !voiceEnabled ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        return;
      }
      const synth = window.speechSynthesis;
      synth.cancel();
      const utter = new SpeechSynthesisUtterance(cue.text);
      utter.lang = 'fr-FR';
      utter.rate = 0.98;
      utter.pitch = 1.03;
      const voices = synth.getVoices();
      const frVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith('fr-fr')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
      if (frVoice) {
        utter.voice = frVoice;
      }
      synth.speak(utter);
    },
    [voiceEnabled],
  );

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  useEffect(() => {
    if (!isPlaying) {
      lastCueRef.current = null;
      stopSpeech();
    }
  }, [isPlaying, stopSpeech]);

  useEffect(() => {
    if (!voiceEnabled) {
      stopSpeech();
    }
  }, [voiceEnabled, stopSpeech]);

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || vid.paused || !voiceEnabled) return;
    const t = vid.currentTime;
    const cue = VOICEOVER_CUES.find((c) => t >= c.start && t < c.end);
    if (cue && lastCueRef.current !== cue.id) {
      lastCueRef.current = cue.id;
      speakCue(cue);
    }
  };

  const handlePlayEvent = () => {
    const vid = videoRef.current;
    if (!vid || !voiceEnabled) return;
    const t = vid.currentTime;
    const cue = VOICEOVER_CUES.find((c) => t >= c.start && t < c.end);
    if (cue) {
      lastCueRef.current = cue.id;
      speakCue(cue);
    }
  };

  const handleSeeked = () => {
    lastCueRef.current = null;
    stopSpeech();
    const vid = videoRef.current;
    if (vid && !vid.paused && voiceEnabled) {
      const cue = VOICEOVER_CUES.find(
        (c) => vid.currentTime >= c.start && vid.currentTime < c.end,
      );
      if (cue) {
        lastCueRef.current = cue.id;
        speakCue(cue);
      }
    }
  };

  const handlePauseOrEnd = () => {
    stopSpeech();
    if (videoRef.current?.ended) {
      lastCueRef.current = null;
    }
  };

  const toggleVoice = () => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeech();
      } else {
        lastCueRef.current = null;
      }
      return next;
    });
  };

  return (
    <section
      id="presentation"
      aria-labelledby="promo-video-title"
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 pt-2 pb-8"
    >
      <div className="rounded-3xl bg-[#0B224C] border-2 border-amber-400/80 shadow-2xl overflow-hidden">
        {/* En-tête du bloc */}
        <div className="px-4 sm:px-6 py-3.5 bg-[#06132E] border-b border-amber-400/40 flex items-center justify-center gap-2">
          <Film className="w-4 h-4 text-amber-300 shrink-0" />
          <h2
            id="promo-video-title"
            className="text-sm sm:text-base font-extrabold uppercase tracking-[0.16em] text-amber-300 text-center"
          >
            Vidéo de présentation
          </h2>
        </div>

        {/* Cadre vidéo responsive (ne se lance JAMAIS automatiquement) */}
        <div className="relative w-full bg-gradient-to-b from-[#0F2A5E] via-[#0B224C] to-[#06132E] overflow-hidden">
          {!isPlaying ? (
            <button
              type="button"
              onClick={() => {
                lastCueRef.current = null;
                setIsPlaying(true);
              }}
              aria-label="Lire la vidéo de présentation UnivPro ScolaPro"
              className="group relative w-full aspect-video min-h-[280px] sm:min-h-[360px] flex flex-col items-center justify-center p-4 sm:p-8 text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-300 focus:ring-inset"
            >
              {/* Halo doré discret sur fond bleu nuit */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(250,204,21,0.14)_0%,transparent_65%)]"
              />

              {/* Grand logo complet UnivPro ScolaPro au centre */}
              <div className="relative z-10 flex flex-col items-center justify-center gap-2.5 sm:gap-3.5 w-full">
                <div className="relative w-44 h-44 sm:w-56 sm:h-56 md:w-64 md:h-64 rounded-2xl overflow-hidden shadow-2xl border border-amber-400/50 bg-[#0B224C] flex items-center justify-center">
                  <img
                    src={LOGO_FULL_URL}
                    alt="Logo complet UnivPro ScolaPro"
                    className="w-full h-full object-contain"
                  />
                  {/* Gros bouton Play doré placé plus haut pour ne jamais cacher "UnivPro ScolaPro" */}
                  <span className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
                    <span className="w-14 h-14 sm:w-16 sm:h-16 md:w-[72px] md:h-[72px] rounded-full bg-[#FACC15] text-[#000000] border-4 border-white/85 shadow-[0_0_28px_rgba(250,204,21,0.6)] flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                      <Play className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 fill-current ml-0.5" />
                    </span>
                  </span>
                </div>
                <p className="text-base sm:text-xl md:text-2xl font-extrabold text-amber-300 tracking-tight drop-shadow">
                  Gère ton école autrement
                </p>
              </div>
            </button>
          ) : PROMO_VIDEO_URL ? (
            <div className="relative w-full py-4 sm:py-6 px-3 flex flex-col items-center justify-center bg-[#06132E]">
              {/* Barre d'actions compacte au-dessus de la vidéo 9:16 */}
              <div className="w-full max-w-[340px] flex items-center justify-between gap-2 mb-3">
                <button
                  type="button"
                  onClick={toggleVoice}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                    voiceEnabled
                      ? 'bg-[#0B224C] border-amber-400/80 text-amber-300 hover:bg-[#13336e]'
                      : 'bg-[#0B224C]/60 border-white/25 text-white/75 hover:bg-[#0B224C]'
                  }`}
                >
                  {voiceEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{voiceEnabled ? 'Voix off FR' : 'Voix coupée'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPlaying(false)}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#0B224C] border border-amber-400/70 text-amber-300 text-xs font-bold hover:bg-[#13336e] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span>Couverture</span>
                </button>
              </div>

              {/* Lecteur vertical 9:16 net et léger pour mobile & partage WhatsApp */}
              <div className="w-full max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-2xl bg-[#040c1f]">
                <video
                  ref={videoRef}
                  src={PROMO_VIDEO_URL}
                  poster={LOGO_FULL_URL}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  onPlay={handlePlayEvent}
                  onTimeUpdate={handleTimeUpdate}
                  onSeeked={handleSeeked}
                  onPause={handlePauseOrEnd}
                  onEnded={handlePauseOrEnd}
                  className="w-full h-full object-cover bg-[#040c1f]"
                >
                  Votre navigateur ne prend pas en charge la lecture vidéo.
                </video>
              </div>
            </div>
          ) : (
            <div className="relative w-full min-h-[280px] flex flex-col items-center justify-center p-6 text-center bg-[#06132E] space-y-3">
              <div className="w-16 h-16 rounded-full border-2 border-amber-400/70 bg-[#0B224C] flex items-center justify-center">
                <Film className="w-8 h-8 text-amber-300" />
              </div>
              <p className="text-xl sm:text-2xl font-extrabold text-amber-300">
                Vidéo à venir
              </p>
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                className="mt-2 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#FACC15] text-[#000000] text-xs sm:text-sm font-bold hover:bg-[#EAB308] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retour à la couverture</span>
              </button>
            </div>
          )}
        </div>

        {/* Texte descriptif & boutons d'action */}
        <div className="px-5 sm:px-8 py-6 bg-[#06132E] border-t border-amber-400/40 text-center space-y-4">
          <p className="text-sm sm:text-base text-white leading-relaxed max-w-2xl mx-auto font-medium">
            Découvre comment UnivPro ScolaPro gère ton école, tes élèves, tes paiements
            et tes professeurs, tout sur ton téléphone.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSubscribe}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[52px] px-8 py-3 rounded-xl bg-[#FACC15] text-[#000000] font-extrabold text-base hover:bg-[#EAB308] transition-colors shadow-lg cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Je veux m'abonner</span>
            </button>
            {PROMO_VIDEO_URL && (
              <a
                href={PROMO_VIDEO_URL}
                download="UnivPro-ScolaPro-Presentation-30s.mp4"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[52px] px-6 py-3 rounded-xl bg-[#0B224C] border border-amber-400/70 text-amber-300 font-bold text-sm hover:bg-[#13336e] transition-colors"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Télécharger la vidéo (MP4)</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

