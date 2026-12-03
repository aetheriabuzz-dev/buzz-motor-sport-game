// What the city says about you: a ticker along the top where the DJ and the
// rivals talk about the night's business — a lap record, a bust, the police
// coming, a championship round, money in the road.
//
// Every voice is written its own way: the DJ talks like radio, Tray shouts,
// Slim keeps it low and slow, Rico counts money, Ash races clean and Kadeem
// talks like he owns the place.

const SHOW = 4.2;
const GAP = 1.2;
const QUEUE = 3;

const LINES = {
  record: [
    { who: 'DJ', text: 'New lap record out there tonight, and the phone lines are already lit.' },
    { who: 'Tray', text: 'That lap do not count. He cut that corner. I saw it with my own eyes.' },
    { who: 'Slim', text: 'Smooth lap. Real smooth. Can not even be mad at it.' },
    { who: 'Ash', text: 'Clean line, clean time. That is how a lap is supposed to look.' },
    { who: 'Kadeem', text: 'Fastest lap in this city. Enjoy it while it is yours.' }
  ],
  bust: [
    { who: 'DJ', text: 'Sirens on Rosecrans, and somebody just had their night ended for them.' },
    { who: 'Tray', text: 'Ha! Told him the cops do not play on Alondra.' },
    { who: 'Slim', text: 'Should have kept it quiet. Low and slow, that is the way.' },
    { who: 'Rico', text: 'That is what happens without the right lawyer on retainer.' },
    { who: 'Kadeem', text: 'Booked. The city does not wait for anybody.' }
  ],
  chase: [
    { who: 'DJ', text: 'Police radio is buzzing. Somebody out there is running from the boys in blue.' },
    { who: 'Tray', text: 'Run it! Do not stop for nothing, not one red light!' },
    { who: 'Slim', text: 'Too loud. Told him it was too loud out there.' },
    { who: 'Ash', text: 'Break away clean or they box you in. Twenty seconds of air.' },
    { who: 'Kadeem', text: 'Nobody outruns them forever. But go on and try.' }
  ],
  series: [
    { who: 'DJ', text: 'He just took a round of the strip championship. Whole place is going wild.' },
    { who: 'Tray', text: 'Lucky. That is all that was. Lucky.' },
    { who: 'Slim', text: "Stringing rounds together now. Ain't nobody in this city doing that." },
    { who: 'Rico', text: 'That trophy is worth more than the car he is driving it in.' },
    { who: 'Ash', text: 'Points on the board. Keep stacking them and do not get cute.' },
    { who: 'Kadeem', text: 'A round is a round. The city is still mine.' }
  ],
  bag: [
    { who: 'DJ', text: 'Somebody just found money in the middle of the road. Only in Compton.' },
    { who: 'Tray', text: 'That is my money! I dropped that back there!' },
    { who: 'Slim', text: 'Money on the street never stays on the street for long.' },
    { who: 'Rico', text: 'Chump change. Real money is down on the harbor.' },
    { who: 'Ash', text: 'Pick it up and keep moving. Somebody saw you stop.' }
  ],
  camera: [
    { who: 'DJ', text: 'Camera on the strip just lit somebody up. Hope they had the cash for that one.' },
    { who: 'Tray', text: 'Lift for the camera! It does not care how quick you were going!' },
    { who: 'Slim', text: 'Saw the flash from here. Somebody is paying for that pass tonight.' },
    { who: 'Rico', text: 'A fine is cheaper than a lawyer. Ask me how I know.' },
    { who: 'Ash', text: 'That camera has taken more off this city than the police have.' },
    { who: 'Kadeem', text: 'Flash on the strip. Somebody just bought the city a camera again.' }
  ],
  strip: [
    { who: 'DJ', text: 'Quickest quarter mile this city has seen, and it came off the line on Harbor Gateway.' },
    { who: 'Tray', text: 'That clock is wrong. Nobody runs that quick down this strip.' },
    { who: 'Slim', text: 'Quick off the line and gone. Real smooth, real smooth.' },
    { who: 'Rico', text: 'That run is worth more than the car it was made in.' },
    { who: 'Ash', text: 'Clean run, clean clock. That is how the quarter mile is supposed to look.' },
    { who: 'Kadeem', text: 'Fastest down the strip. Enjoy it while the board still says so.' }
  ],
  marshal: [
    { who: 'DJ', text: 'The marshal just waved that one off the line. Smoking and bent, and it is not running tonight.' },
    { who: 'Tray', text: 'He waved you off! Take that car to the shop before you bring it back down here.' },
    { who: 'Slim', text: 'Flag is up. That car is smoking on the line and the marshal saw it before the tree did.' },
    { who: 'Rico', text: 'No run for that one. Bent panels and the engine missing, and the marshal does not play.' },
    { who: 'Ash', text: 'Hammer it straight, then come back. The marshal will not put a wrecked car down the strip.' },
    { who: 'Kadeem', text: 'Waved off. That car is smoking on the line, and nobody is staking anything on it.' }
  ],
  tech: [
    { who: 'DJ', text: 'Tech is turning cars away on the line tonight. Bring something that fits the class.' },
    { who: 'Tray', text: 'Over the class! Strip it out and come back, and do not waste the tree.' },
    { who: 'Slim', text: 'Read the card beside the tree before you pull up. Weight is weight.' },
    { who: 'Rico', text: 'He weighed that car and sent it home. No run for a car over the class.' },
    { who: 'Ash', text: 'Cage, weight and the set — all on the card. Read it before the green.' },
    { who: 'Kadeem', text: 'Not tonight. Take the weight out of it and the strip is yours.' }
  ],
  last: [
    { who: 'DJ', text: 'Last run of the night coming down to the line. Watch the tower for the bulb.' },
    { who: 'Tray', text: 'Last one tonight! Get it down the strip before they shut the place on us.' },
    { who: 'Slim', text: 'Last pass of the night. One more off the line and the strip is done.' },
    { who: 'Rico', text: 'Last run is yours. Make it worth the drive, because there is nothing after it.' },
    { who: 'Ash', text: 'That is the last one of the night. The tower bulb waits for it to come through.' },
    { who: 'Kadeem', text: 'Last pass. Come through the line and the strip is closed until tomorrow night.' }
  ],
  grudge: [
    { who: 'DJ', text: 'Grudge night on the strip, and somebody has called a man out for money. One run and it is settled.' },
    { who: 'Tray', text: 'You called him out! He is lining up, and he is not going to be nice about it.' },
    { who: 'Slim', text: 'Called out from the board and put on the line. Low and slow, and take his money.' },
    { who: 'Rico', text: 'Money on the line at the strip. Somebody is going home lighter tonight.' },
    { who: 'Ash', text: 'A grudge is one run and no second chance. Clean off the green and it is yours.' },
    { who: 'Kadeem', text: 'He took the call. Now take his stake down the quarter mile.' }
  ]
};

export class Chatter {
  constructor() {
    this.queue = [];
    this.current = null;
    this.timer = 0;
    this.last = null;

    const hud = document.getElementById('hud');
    this.el = document.createElement('div');
    this.el.className = 'bm-chatter';

    this.speakerEl = document.createElement('div');
    this.speakerEl.className = 'bm-chatter-speaker';

    this.lineEl = document.createElement('div');
    this.lineEl.className = 'bm-chatter-line';

    this.el.appendChild(this.speakerEl);
    this.el.appendChild(this.lineEl);
    hud.appendChild(this.el);
  }

  /// Something worth talking about: 'record', 'bust', 'chase', 'series', 'bag',
  /// 'camera', 'strip', 'marshal', 'tech', 'last', 'grudge'.
  announce(kind) {
    const bank = LINES[kind];
    if (!bank || bank.length === 0) return;

    let pick = bank[Math.floor(Math.random() * bank.length)];
    // Never the same line twice running while there is another to say.
    if (this.last === pick && bank.length > 1) {
      pick = bank[(bank.indexOf(pick) + 1) % bank.length];
    }

    this.last = pick;
    this.queue.push(pick);
    if (this.queue.length > QUEUE) this.queue.shift();
  }

  /// A line said out of turn, rather than one off the bank: the DJ reading
  /// what the sky is about to do.
  say(text, who = 'DJ') {
    if (!text) return;

    this.queue.push({ who, text });
    if (this.queue.length > QUEUE) this.queue.shift();
  }

  update(dt) {
    if (this.current) {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.current = null;
        this.el.classList.remove('show');
        this.timer = GAP;
      }
      return;
    }

    if (this.timer > 0) {
      this.timer -= dt;
      return;
    }

    const next = this.queue.shift();
    if (!next) return;

    this.current = next;
    this.speakerEl.textContent = next.who;
    this.lineEl.textContent = next.text;
    this.el.classList.add('show');
    this.timer = SHOW;
  }

  dispose() {
    this.el.remove();
  }
}
