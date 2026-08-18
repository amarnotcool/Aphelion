import { useRef, useCallback, useState, useEffect } from 'react';

/**
 * Procedural soundtrack. Nothing is loaded from disk -- every voice is
 * synthesised, so the whole score costs zero bytes of download.
 *
 * Three layers:
 *   - a sustained harmonic drone (the bed)
 *   - filtered noise standing in for solar wind, which opens up with speed
 *   - one-shot transition cues fired when the camera reaches a new body
 */

// A minor pentatonic, climbing across the eleven stages. Rising pitch as the
// camera travels outward gives the sequence a sense of ascent without needing
// any musical arrangement.
const STAGE_SCALE = [
  220.0, // A3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0, // G4
  440.0, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
];

type AudioGraph = {
  ctx: AudioContext;
  master: GainNode;
  droneBus: GainNode;
  sfxBus: GainNode;
  droneFilter: BiquadFilterNode;
  windFilter: BiquadFilterNode;
  windGain: GainNode;
  noiseBuffer: AudioBuffer;
  sources: AudioScheduledSourceNode[];
};

function makeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function useSpaceAudio() {
  const [isPlaying, setIsPlaying] = useState(false);
  const graphRef = useRef<AudioGraph | null>(null);

  const buildGraph = useCallback((): AudioGraph | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.9, now + 2.5);
      master.connect(ctx.destination);

      // Separate buses so a transition cue can be loud without the drone
      // having to duck, and so intensity automation only touches the bed.
      const droneBus = ctx.createGain();
      droneBus.gain.setValueAtTime(0.28, now);
      droneBus.connect(master);

      const sfxBus = ctx.createGain();
      sfxBus.gain.setValueAtTime(0.9, now);
      sfxBus.connect(master);

      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(180, now);
      droneFilter.Q.setValueAtTime(3, now);
      droneFilter.connect(droneBus);

      const sources: AudioScheduledSourceNode[] = [];

      // --- Sustained drone: root, a detuned partner for slow beating, and a
      // fifth. The beating between 55 and 55.4Hz is what stops it sounding
      // like a held synth note.
      const voices: Array<[OscillatorType, number, number]> = [
        ['sawtooth', 55.0, 0.3],
        ['sine', 55.4, 0.4],
        ['triangle', 82.4, 0.2],
      ];
      for (const [type, freq, gain] of voices) {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        const g = ctx.createGain();
        g.gain.setValueAtTime(gain, now);
        osc.connect(g);
        g.connect(droneFilter);
        osc.start();
        sources.push(osc);
      }

      // --- Solar wind: band-passed noise, modulated by travel speed.
      const noiseBuffer = makeNoiseBuffer(ctx);

      const wind = ctx.createBufferSource();
      wind.buffer = noiseBuffer;
      wind.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(320, now);
      windFilter.Q.setValueAtTime(4, now);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.02, now);

      wind.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      wind.start();
      sources.push(wind);

      return {
        ctx,
        master,
        droneBus,
        sfxBus,
        droneFilter,
        windFilter,
        windGain,
        noiseBuffer,
        sources,
      };
    } catch (e) {
      console.warn('AudioContext initialization prevented:', e);
      return null;
    }
  }, []);

  const toggleAudio = useCallback(() => {
    const existing = graphRef.current;

    if (!existing) {
      const graph = buildGraph();
      if (!graph) return;
      graphRef.current = graph;
      setIsPlaying(true);
      return;
    }

    if (existing.ctx.state === 'running') {
      void existing.ctx.suspend();
      setIsPlaying(false);
    } else {
      void existing.ctx.resume();
      setIsPlaying(true);
    }
  }, [buildGraph]);

  /**
   * One-shot cue when the camera arrives at a new body: a rising noise sweep,
   * a struck bell tone pitched by stage, and a sub drop underneath it.
   */
  const playStageTransition = useCallback((stageIndex: number) => {
    const graph = graphRef.current;
    if (!graph || graph.ctx.state !== 'running') return;

    const { ctx, sfxBus, noiseBuffer } = graph;
    const t0 = ctx.currentTime;

    // Every node here is disposable: it is stopped on a schedule and
    // disconnects itself, so repeated cues do not accumulate a node graph.
    const disposeOnEnd = (node: AudioScheduledSourceNode, ...chain: AudioNode[]) => {
      node.onended = () => {
        node.disconnect();
        for (const n of chain) n.disconnect();
      };
    };

    // 1. Whoosh -- noise through a bandpass that sweeps up then falls away.
    const sweep = ctx.createBufferSource();
    sweep.buffer = noiseBuffer;
    sweep.loop = true;

    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass';
    sweepFilter.Q.setValueAtTime(1.5, t0);
    sweepFilter.frequency.setValueAtTime(200, t0);
    sweepFilter.frequency.exponentialRampToValueAtTime(2400, t0 + 0.5);
    sweepFilter.frequency.exponentialRampToValueAtTime(300, t0 + 1.6);

    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.0001, t0);
    sweepGain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.2);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.7);

    sweep.connect(sweepFilter);
    sweepFilter.connect(sweepGain);
    sweepGain.connect(sfxBus);
    disposeOnEnd(sweep, sweepFilter, sweepGain);
    sweep.start(t0);
    sweep.stop(t0 + 1.75);

    // 2. Bell -- fundamental plus two slightly stretched partials, which is
    // what makes it read as struck metal rather than a plain sine beep.
    const root = STAGE_SCALE[stageIndex % STAGE_SCALE.length];
    const partials: Array<[number, number, number]> = [
      [1, 0.15, 2.8],
      [2.01, 0.055, 1.9],
      [3.03, 0.025, 1.1],
    ];
    for (const [ratio, peak, decay] of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(root * ratio, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decay);

      osc.connect(g);
      g.connect(sfxBus);
      disposeOnEnd(osc, g);
      osc.start(t0);
      osc.stop(t0 + decay + 0.05);
    }

    // 3. Sub drop -- felt more than heard, gives the cue some weight.
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(72, t0);
    sub.frequency.exponentialRampToValueAtTime(38, t0 + 0.5);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, t0);
    subGain.gain.exponentialRampToValueAtTime(0.2, t0 + 0.03);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);

    sub.connect(subGain);
    subGain.connect(sfxBus);
    disposeOnEnd(sub, subGain);
    sub.start(t0);
    sub.stop(t0 + 0.95);
  }, []);

  /**
   * Ties the bed to how fast the camera is moving, 0-1. Scrolling hard opens
   * the drone's filter and pushes the wind up; resting closes both.
   */
  const setTravelIntensity = useCallback((intensity: number) => {
    const graph = graphRef.current;
    if (!graph || graph.ctx.state !== 'running') return;

    const v = Math.max(0, Math.min(1, intensity));
    const now = graph.ctx.currentTime;

    // setTargetAtTime rather than setValueAtTime: this is called continuously,
    // and stepping a filter cutoff produces audible zipper noise.
    graph.droneFilter.frequency.setTargetAtTime(170 + v * 560, now, 0.3);
    graph.windGain.gain.setTargetAtTime(0.018 + v * 0.085, now, 0.35);
    graph.windFilter.frequency.setTargetAtTime(300 + v * 900, now, 0.35);
  }, []);

  // Tear the graph down on unmount -- an un-closed AudioContext keeps an audio
  // thread (and the whole node graph) alive for the lifetime of the document.
  useEffect(() => {
    return () => {
      const graph = graphRef.current;
      if (!graph) return;

      for (const source of graph.sources) {
        try {
          source.stop();
        } catch {
          // already stopped
        }
        source.disconnect();
      }
      graph.droneFilter.disconnect();
      graph.windFilter.disconnect();
      graph.windGain.disconnect();
      graph.droneBus.disconnect();
      graph.sfxBus.disconnect();
      graph.master.disconnect();
      void graph.ctx.close();
      graphRef.current = null;
    };
  }, []);

  return { isPlaying, toggleAudio, playStageTransition, setTravelIntensity };
}
