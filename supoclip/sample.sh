# Synthetic talking-head stand-in: macOS speech over a moving test pattern.
make_sample() {
  say -r 165 -o out/sample.aiff "Here is the biggest mistake people make when they learn something new. They read for weeks and never build anything. The fix is simple. Pick a project so small that you can finish it tonight. I once spent three months studying web design and shipped nothing. Then I built one ugly page in an evening, and I learned more from that than from every book. Why does this work? Because a real project shows you exactly what you do not know. Your gaps stop being theory and become a list. So here is the rule. For every hour you read, spend two hours building. Break things on purpose. Ask why they broke. Keep a notebook of every error and how you fixed it. After thirty days, that notebook will be worth more than any course you can buy. Start tonight. Make something small, make it bad, and then make it better tomorrow." &&
  ffmpeg -nostdin -loglevel error -y -f lavfi -i testsrc2=size=1280x720:rate=30 -i out/sample.aiff -shortest \
    -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac out/sample.mp4 && rm out/sample.aiff
}
