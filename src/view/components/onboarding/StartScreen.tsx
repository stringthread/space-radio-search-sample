export function StartScreen({ onStart }: { onStart: () => void }) {
  return <div className="start-screen"><div className="start-card">
    <div className="start-icon" aria-hidden="true"><span>✳</span></div>
    <div className="eyebrow">INCOMING TRANSMISSION <span>／</span> 受信準備</div>
    <h2>宇宙に、耳を澄ませる。</h2>
    <p>マウスで向きを変え、スクロールで周波数を調整。<br />向きと周波数を合わせてクリックし、信号を発見しましょう。<br />ホイールクリックで調整音を切り替えます。</p>
    <button type="button" onClick={onStart}>探索をはじめる <span>↗</span></button>
    <small>音が流れます。音量にご注意ください。<br />クリックするとカーソルが固定されます。</small>
  </div></div>;
}
