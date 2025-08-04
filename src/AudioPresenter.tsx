import { useEffect, useRef } from "react";

function AudioPresenter({
  playing,
  analyser,
  player,
}: {
  playing: boolean;
  analyser: AnalyserNode;
  player: HTMLAudioElement;
}) {
  const canvas = useRef<HTMLCanvasElement>();

  useEffect(() => {
    if (canvas.current) {
      const parentWidth = canvas.current.parentElement?.clientWidth as number;
      canvas.current.height = 300;
      canvas.current.width = parentWidth;

      if (!playing) return;

      const ctx = canvas.current.getContext("2d") as CanvasRenderingContext2D;

      analyser.fftSize = 2048;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      function animate() {
        if (!canvas.current) return;
        if (!playing) return;

        requestAnimationFrame(animate);

        ctx.clearRect(0, 0, canvas.current.width, canvas.current.height);

        analyser.getByteFrequencyData(dataArray);

        ctx.fillStyle = "#000";

        const HEIGHT = canvas.current.height;

        var barWidth = Math.ceil(canvas.current.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (var i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 255) * HEIGHT;

          var r = barHeight + 25 * (i / bufferLength);
          var g = HEIGHT * (i / bufferLength);
          var b = Math.random() * 255;

          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.fillRect(x, HEIGHT - barHeight, barWidth, barHeight);

          x += barWidth + 1;
          // console.log(barHeight);
        }
      }

      animate();
    }

    return () => {};
  }, [canvas, playing]);

  return <canvas className="bg-[#555555]" ref={canvas as any}></canvas>;
}

export default AudioPresenter;
