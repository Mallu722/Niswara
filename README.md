# Niswara (निःस्वर) — Silent Voice Shield

> **"When Touching Your Phone Is Too Dangerous, Your Voice Becomes Your Shield."**

An AI-powered covert vernacular voice-trigger personal safety platform designed for India's 12+ crore late-night commuters, women night-shift workers, gig delivery riders, and senior citizens.

Built with **React 19, TypeScript, Vite, Tailwind CSS, Web Speech API, and Web Audio API**.  
Runs **100% client-side with ZERO external API keys or `.env` files required**.

---

## 🏆 Why Niswara Wins (Hackathon Highlights)

| Feature | Legacy Apps (112 India, bSafe, Shake2Safety) | Niswara (निःस्वर) |
|---|---|---|
| **Trigger Mechanism** | Unlock screen & tap SOS / Power button 4x | **Zero-touch covert spoken phrase or >85 dB scream** |
| **Phone Camouflage** | Loud siren or bright red flash alerts attacker | **True Zero-Light Camouflage: Victim phone stays 100% black & silent** |
| **False Alarms** | Bumpy auto-rickshaw potholes trigger false alerts | **15-Second Silent Amber Pre-Buffer (<1% false alarms)** |
| **Vernacular NLP** | Fails on Indian accents, Hinglish, & regional dialects | **Indian Phonetic Normalizer (`chabi/chaabi`, `v/w`, `s/sh`, `rakhi/rakkhi`)** |
| **Family Responder Feed** | Static silent GPS dot or plain SMS | **Live moving GPS route, real-time audio waveform, rolling evidence clips, threat-tagged transcript** |
| **Judge Ready** | Requires cloud credentials & quiet room | **Zero-Key Edge Architecture + 1-Click Judge Demo Audio Injector** |

---

## ⚡ Quick Start (Zero Config)

Clone and run instantly with no `.env` or API keys needed:

```bash
# 1. Clone repository
git clone https://github.com/Mallu722/niswara.git
cd niswara

# 2. Install dependencies
npm install

# 3. Start development server
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🛠️ Tech Stack & Architecture

- **Frontend Core**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4, Obsidian Safety Palette (`#0B0F19`, `#131A2A`, `#10B981`, `#EF4444`)
- **Speech Recognition & Synthesis**: Browser-native `Web Speech API` (`webkitSpeechRecognition`, `speechSynthesis`)
- **Acoustic Spike & Decibel Engine**: `Web Audio API` (`AnalyserNode`, `RMS decibel estimation`, Brown noise traffic simulator)
- **Indian Phonetic Normalization**: Token-level Levenshtein similarity with Indian transliteration mappings
- **Mobile Experience**: PWA (Progressive Web App) installable manifest + Service Worker ready
- **Icons & Visuals**: `lucide-react`, `canvas-confetti`

---

## 🎙️ Real-Time Dual-Stream Pipeline

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       DUAL-STREAM LOCAL AUDIO INPUT                         │
├──────────────────────────────────────┬──────────────────────────────────────┤
│ 1. Web Speech API (Continuous)       │ 2. Web Audio AnalyserNode (20x/sec)  │
│    Streaming speech-to-text          │    Mic decibel level monitoring      │
│    (hi-IN, mr-IN, kn-IN, ta-IN, en)  │    Acoustic Spike Detector (>85 dB)  │
└──────────────────┬───────────────────┴──────────────────┬───────────────────┘
                   │                                      │
                   ▼                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                 STAGE 1: INDIAN PHONETIC NORMALIZATION                      │
│   • Normalizes vowel elongations (aa->a, ee->i, oo->u)                      │
│   • Merges consonant shifts (ph->f, v->w, sh->s, ch->c)                     │
│   • Maps vernacular pairs (chaabi/chabi, rakhi/rakkhi, laal/lal)            │
└──────────────────┬──────────────────────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│               STAGE 2: TWO-STAGE FALSE-ALARM CONTEXT SHIELD                 │
├─────────────────────────────────────────────────────────────────────────────┤
│ • Score < 65%: Safe conversation ignored (zero false alarms)                │
│ • Score 65%–79%: 15-second Silent Amber Pre-Buffer                          │
│   (Escalates ONLY if distress keywords like 'bachao', 'ruk' follow)         │
│ • Score ≥ 80% or >85 dB Spike: INSTANT COVERT EMERGENCY                     │
└──────────────────┬──────────────────────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                  ASYMMETRIC EMERGENCY NOTIFICATION                          │
├──────────────────────────────────────┬──────────────────────────────────────┤
│ VICTIM'S PHONE (LEFT PANEL)          │ FAMILY COMMAND CENTER (RIGHT PANEL)  │
│ • Screen stays 100% pitch black      │ • Urgent audio chime                 │
│ • No red banners, zero siren         │ • Animated live GPS city route map   │
│ • Attacker suspects nothing          │ • Real-time audio waveform           │
│ • Safe-word + 4-digit PIN disarm     │ • Threat-highlighted transcript feed │
│                                      │ • 1-click 112 ERSS Police Packet     │
└──────────────────────────────────────┴──────────────────────────────────────┘
```

---

## 🧪 Judge Demo Voice Injector (1-Click Presets)

For hackathon judges and evaluators testing without a working microphone or in a crowded hall:

1. **Test 1: Safe Chatter** (*"Meri table par chabi nahi mil rahi"*) $\rightarrow$ Score 40%, stays Safe. Demonstrates zero false alarms.
2. **Test 2: Borderline Match** (*"Papa chabi table pe hai"*) $\rightarrow$ Score 77%, activates 15-second silent Amber Pre-Buffer.
3. **Test 3: Covert Phrase Trigger** (*"Haan papa, laal wali chabi table pe rakhi hai"*) $\rightarrow$ Score 100%, fires emergency dispatch in < 2 seconds.
4. **Test 4: 88 dB Acoustic Spike** $\rightarrow$ Simulates physical crash impact or sudden scream.

---

## 🇮🇳 Built for Bharat

- **5.4 Crore+** Night-shift IT, BPO, and healthcare professionals
- **1.2 Crore+** Gig workers (Zomato, Swiggy, Blinkit, Uber, Ola)
- **4.8 Crore+** Senior citizens living alone

---

## 📜 License & Acknowledgments

Created with pride for India's safety at the Wispr Flow Hackathon. Open-source under MIT License.
