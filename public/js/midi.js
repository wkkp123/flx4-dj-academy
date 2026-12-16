/**
 * FLX4 DJ Academy — Web MIDI API Integration Layer
 * Ready for physical Pioneer DJ / AlphaTheta DDJ-FLX4 USB-C connection.
 * Maps standard DDJ-FLX4 MIDI notes & CC messages to the same unified deck/mixer actions.
 */

export class FLX4MidiController {
  constructor(handlers) {
    this.handlers = handlers;
    this.access = null;
    this.connectedDevices = [];
    this.onStatusChange = null;
  }

  isSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
  }

  async connect() {
    if (!this.isSupported()) {
      return { ok: false, message: '이 브라우저는 Web MIDI를 지원하지 않습니다. Chrome 또는 Edge를 사용해 주세요.' };
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.bindInputs();
      this.access.onstatechange = () => this.bindInputs();
      return {
        ok: true,
        devices: this.connectedDevices,
        message: this.connectedDevices.length
          ? `MIDI 연결됨: ${this.connectedDevices.join(', ')}`
          : 'MIDI 준비 완료! DDJ-FLX4를 USB로 연결하면 자동 인식됩니다.',
      };
    } catch (err) {
      return { ok: false, message: `MIDI 권한 오류: ${err.message}` };
    }
  }

  bindInputs() {
    if (!this.access) return;
    this.connectedDevices = [];
    for (const input of this.access.inputs.values()) {
      if (input.state === 'connected') {
        this.connectedDevices.push(input.name || 'MIDI Device');
        input.onmidimessage = (e) => this.handleMidiMessage(e);
      }
    }
    if (this.onStatusChange) {
      this.onStatusChange(this.connectedDevices);
    }
  }

  handleMidiMessage(event) {
    const [status, data1, data2] = event.data;
    const msgType = status & 0xf0;
    const channel = status & 0x0f; // 0 = Deck 1, 1 = Deck 2, 6 = Mixer (Pioneer standard)

    // Note On (0x90)
    if (msgType === 0x90 && data2 > 0) {
      const deck = channel === 1 ? 2 : 1;
      if (data1 === 0x0b) this.handlers.onPlayToggle?.(deck);
      else if (data1 === 0x0c) this.handlers.onCuePress?.(deck);
      else if (data1 === 0x58) this.handlers.onSync?.(deck);
      // Hot Cues (0x00..0x07 on channels 7/9 in Pioneer mapping)
      else if (channel === 7 && data1 <= 7) this.handlers.onHotCue?.(1, data1);
      else if (channel === 9 && data1 <= 7) this.handlers.onHotCue?.(2, data1);
    }

    // Note Off (0x80) or Note On vel 0 for Cue release
    if ((msgType === 0x80 || (msgType === 0x90 && data2 === 0)) && data1 === 0x0c) {
      const deck = channel === 1 ? 2 : 1;
      this.handlers.onCueRelease?.(deck);
    }

    // Control Change (0xB0)
    if (msgType === 0xb0) {
      const norm = data2 / 127; // 0..1
      const bipolar = (data2 - 64) / 63; // -1..+1

      if (channel === 6) {
        // Mixer channel
        if (data1 === 0x1f) this.handlers.onCrossfader?.(bipolar);
        else if (data1 === 0x17) this.handlers.onCfx?.(1, bipolar);
        else if (data1 === 0x18) this.handlers.onCfx?.(2, bipolar);
      } else if (channel === 0 || channel === 1) {
        const deck = channel + 1;
        if (data1 === 0x13) this.handlers.onFader?.(deck, norm);
        else if (data1 === 0x04) this.handlers.onTrim?.(deck, norm * 2);
        else if (data1 === 0x07) this.handlers.onEq?.(deck, 'high', bipolar);
        else if (data1 === 0x0b) this.handlers.onEq?.(deck, 'mid', bipolar);
        else if (data1 === 0x0f) this.handlers.onEq?.(deck, 'low', bipolar);
        else if (data1 === 0x00) this.handlers.onTempo?.(deck, bipolar * 8);
        else if (data1 === 0x22) this.handlers.onJog?.(deck, (data2 - 64) * 0.015);
      }
    }
  }
}
