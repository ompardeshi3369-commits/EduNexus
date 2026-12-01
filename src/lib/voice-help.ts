/** Plain-language guidance for speech-recognition errors. */
export function voiceErrorMessage(error: string): string {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone is blocked. Click the lock icon next to the web address, set Microphone to Allow, then tap the mic again.";
    case "audio-capture":
      return "No microphone found. Plug in or turn on a microphone, then try again.";
    case "network":
      return "Voice needs internet. Check your connection and try again.";
    case "no-speech":
      return "Didn't hear anything. Speak a little louder and closer to the microphone.";
    default:
      return "Voice stopped unexpectedly. Tap the mic to try again.";
  }
}

export const UNSUPPORTED_VOICE =
  "Voice isn't available on this browser. Use Chrome or Edge on a laptop or Android phone. You can still tick students and type as usual.";
