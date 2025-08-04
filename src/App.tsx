import { useRef, useState } from "react";
import AudioPresenter from "./AudioPresenter";

enum RecordingState {
  NOT_RECORDING,
  RECORDING,
  PAUSED_RECORDING,
  FINISHED_RECORDING,
  REPLAYING,
}

// @ts-ignore
String.prototype.toHHMMSS = function () {
  // @ts-ignore
  let sec_num = parseInt(this, 10); // don't forget the second param
  let hours = Math.floor(sec_num / 3600);
  let minutes = Math.floor((sec_num - hours * 3600) / 60);
  let seconds = sec_num - hours * 3600 - minutes * 60;

  if (hours < 10) {
    // @ts-ignore
    hours = "0" + hours;
  }
  if (minutes < 10) {
    // @ts-ignore
    minutes = "0" + minutes;
  }
  if (seconds < 10) {
    // @ts-ignore
    seconds = "0" + seconds;
  }

  return hours + ":" + minutes + ":" + seconds;
};

function enableMic(outputMimeType?: string): Promise<MediaRecorder> {
  return new Promise((resolve, reject) => {
    // @ts-ignore
    // navigator.getUserMedia = navigator.getUserMedia || navigator.webkitGetUserMedia || navigator.mozGetUserMedia || navigator.msGetUserMedia;

    if (navigator.mediaDevices) {
      navigator.mediaDevices
        .getUserMedia({ video: false, audio: true })
        .then((stream) => {
          if (outputMimeType) {
            resolve(new MediaRecorder(stream, { mimeType: outputMimeType }));
          } else {
            resolve(new MediaRecorder(stream));
          }
        })
        .catch(reject);
    } else {
      console.error("Media Decives will work only with SSL.....");
    }
  });
}

function App() {
  const WIDTH = 450;
  const [recording, setRecording] = useState(false);
  const [pausedRecording, setPausedRecording] = useState(true);
  const [pausedReplaying, setPausedReplaying] = useState(true);
  const [replaying, setReplaying] = useState(false);
  const [recorder, setRecorder] = useState<MediaRecorder | undefined>(
    undefined
  );
  const chunks = useRef<Blob[]>([]);
  const [audioPlayer, setAudioPlayer] = useState<HTMLAudioElement | undefined>(
    undefined
  );
  const [analyser, setAnalyser] = useState<AnalyserNode | undefined>(undefined);
  const [mousePosition, setMousePosition] = useState(0);
  const [seekPosition, setSeekPosition] = useState(0);
  const [recordedTime, setRecordedTime] = useState(0);

  const startRecording = () => {
    enableMic()
      .then((recorder) => {
        setRecording(true);
        setRecorder(recorder);

        const interval = setInterval(() => {
          setReplaying((value) => {
            if (value) clearInterval(interval);
            return value;
          });
          setRecordedTime((preValue) => preValue + 1);
        }, 1000);

        recorder.start();
      })
      .catch((err) => {
        alert(err);
      });
  };
  const pauseRecording = () => {
    recorder?.pause();
    setPausedRecording(true);
  };
  const resumeRecording = () => {
    recorder?.resume();
    setPausedRecording(false);
  };
  const stopRecording = () => {
    if (!recorder) return;
    const recStream = recorder.stream;

    if (recStream.getAudioTracks) {
      const tracks = recStream.getAudioTracks();
      tracks.forEach((track) => {
        track.stop();
      });
    } else {
      console.log("No Tracks Found");
    }

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        chunks.current.push(e.data);

        // convert saved chunks to blob
        const blob = new Blob([e.data], { type: "audio/mpeg" });

        // generate audio url from blob
        const audioURL = window.URL.createObjectURL(blob);

        const audioElement = new Audio(audioURL);

        audioElement.onended = () => {
          setSeekPosition(0);
          setPausedReplaying(true);
        };
        audioElement.ontimeupdate = () => {
          setSeekPosition(
            (audioElement.currentTime / audioElement.duration) * WIDTH
          );
        };

        audioElement.onload = () => window.URL.revokeObjectURL(audioURL);

        audioElement.addEventListener("canplay", () => {
          const ctx = new AudioContext();
          const source = ctx.createMediaElementSource(audioElement);
          const analyserNode = ctx.createAnalyser();

          source.connect(analyserNode);
          analyserNode.connect(ctx.destination);

          setAudioPlayer(audioElement);
          setAnalyser(analyserNode);
        });

        setRecording(false);
        setReplaying(true);
      }
    };

    recorder.stop();
  };
  const playRecording = () => {
    audioPlayer?.play();
    setPausedReplaying(false);
  };

  const pauseReplaying = () => {
    audioPlayer?.pause();

    setPausedReplaying(true);
  };

  const downloadRecording = () => {
    const downloadTag = document.createElement("a");
    const blob = new Blob(chunks.current, { type: "audio/mpeg" });
    const audioURL = window.URL.createObjectURL(blob);

    downloadTag.href = audioURL;
    downloadTag.download = "audio.mp3";
    downloadTag.click();

    window.URL.revokeObjectURL(audioURL);
  };

  const flush = () => {
    setRecording(false);
    setPausedRecording(true);
    setPausedReplaying(true);
    setReplaying(false);
    setRecorder(undefined);
    chunks.current = [];
    setAudioPlayer(undefined);
    setAnalyser(undefined);
    setRecordedTime(0);
  };

  return (
    <div className="h-full w-full bg-[#444444] flex justify-center">
      <div
        className="h-full flex justify-center items-center gap-6 flex-col"
        style={{
          minWidth: `${WIDTH}px`,
        }}
      >
        {recording && (
          <span className="text-white text-bold">
            {/* @ts-ignore */}
            current recording time: {recordedTime.toString().toHHMMSS()}
          </span>
        )}
        {/* controls */}
        <div
          className="w-full p-4 bg-[#333333] text-white flex justify-around gap-8
                rounded-sm [&>*]:bg-[#444444] [&>*]:py-2 [&>*]:px-4 [&>*]:rounded-sm"
        >
          {/* for recording */}
          <>
            {!recording && !replaying && (
              <button onClick={() => startRecording()}>record</button>
            )}
            {recording && !pausedRecording && (
              <button onClick={() => pauseRecording()}>pause</button>
            )}
            {recording && pausedRecording && (
              <button onClick={() => resumeRecording()}>resume</button>
            )}
            {recording && (
              <button onClick={() => stopRecording()}>stop recording</button>
            )}
          </>
          {/* for replaying */}
          <>
            {!recording && pausedReplaying && replaying && (
              <button onClick={playRecording}>play</button>
            )}
            {replaying && !pausedReplaying && (
              <button onClick={pauseReplaying}>pause</button>
            )}
            {!recording && replaying && (
              <button
                onClick={() => {
                  flush();
                  startRecording();
                }}
              >
                record
              </button>
            )}
            {!recording && replaying && (
              <button onClick={downloadRecording}>download</button>
            )}
          </>
        </div>
        {replaying && audioPlayer && (
          <>
            <input
              min={0}
              max={1}
              step={0.01}
              defaultValue={audioPlayer.volume}
              onChange={(e) =>
                audioPlayer && (audioPlayer.volume = +e.target.value)
              }
              type="range"
            />
            {/* visual representation */}
            <div
              className="group relative w-full"
              onMouseMove={(e) => {
                const offsetX = e.currentTarget.getBoundingClientRect();
                setMousePosition(Math.abs(offsetX.x - e.clientX));
              }}
              onClick={(e) => {
                if (!audioPlayer) return;
                const offsetX = e.currentTarget.getBoundingClientRect();
                const per = (e.clientX - offsetX.x) / WIDTH;
                console.log(per * audioPlayer.duration);
                audioPlayer.currentTime = per * audioPlayer.duration;
              }}
            >
              <div
                className={`absolute h-full w-[0.125rem] bg-white transition-transform duration-[30ms] origin-left`}
                style={{
                  transform:
                    "translateX(" +
                    Math.min(Math.max(seekPosition, 0), WIDTH).toString() +
                    "px)",
                }}
              ></div>
              <div
                className={`absolute hidden group-hover:block h-full w-1 bg-red-900 transition-transform duration-[30ms] origin-left`}
                style={{
                  transform:
                    "translateX(" +
                    Math.min(Math.max(mousePosition, 0), WIDTH).toString() +
                    "px)",
                }}
              ></div>
              {audioPlayer && analyser && (
                <AudioPresenter
                  playing={!pausedReplaying}
                  analyser={analyser}
                  player={audioPlayer}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
