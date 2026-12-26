// The sponsors page (/sponsors/, /ko/sponsors/, …): who supports Filee, what each of them gave ("Device provided" is a
// product, not money) and how their product works. One entry per company in ENTRIES; its texts are in TEXTS per
// language. Claims a company makes about its own product are worded as theirs, what we tried ourselves as ours.
// The logos on the home page and in the app are separate: sponsors.json in the Filee repository (sponsors.mjs).

import { SITE, alternatesOf, breadcrumbs, downloadCard, escape, icon, paths, renderDocument, sponsorUrl } from './layout.mjs';
import { fill, vars } from './catalog.mjs';
import { md } from './cli-page.mjs';

/** The companies on the page. `kind` picks the tag that says what was given. */
const ENTRIES = [
  { id: 'onemira', name: 'OneMira', url: 'https://onemira.com/products/c1', kind: 'device' },
];

const TEXTS = {
  en: {
    title: 'Sponsors: who supports Filee | Filee',
    description: 'The companies that support Filee, what each of them gave, and how their product works. A device we were given is marked as one.',
    crumb: 'Sponsors',
    h1: 'Sponsors',
    lead: 'The companies that support Filee, and exactly what each of them gave.',
    sponsor: 'Sponsor',
    kinds: { device: 'Device provided' },
    visit: 'Visit {name}',
    become: 'Become a sponsor',
    howTitle: 'How it works',
    triedTitle: 'What we tried ourselves',
    togetherTitle: 'Using it with Filee',
    rulesTitle: 'What the tags mean',
    rules: [
      '**Sponsor**: a company that supports Filee with money or with a product.',
      '**Device provided**: we were given a product free of charge, not money.',
      'We write these texts ourselves. What a company says about its own product is marked as its claim.',
      'A sponsor has no say in what Filee does, and Filee shows no ads.',
    ],
    onemira: {
      lead: 'OneMira makes the C1, a small aluminium recorder that sits on your desk and turns conversations into notes. OneMira says speech becomes text on your own computer or phone, not on a server.',
      facts: [
        ['Company', 'OneMira Digital Intelligence Technology (Hongkong) Co., Limited'],
        ['Product', 'OneMira C1, an AI voice recorder (60 × 64 × 20 mm, 85 g)'],
        ['What we got', 'One C1, free of charge, in December 2026'],
        ['Link', 'A plain link. We earn nothing when you buy.'],
      ],
      how: [
        ['Press and record', 'The C1 records on its own, without a phone or a computer next to it. Its top turns while it records, so everyone at the table can see it. OneMira gives up to 45 hours per charge.'],
        ['Send it to your device', 'The recording goes to the OneMira app on Windows, macOS, iPhone or Android, over Bluetooth or a USB-C cable.'],
        ['Get text and notes', 'The app downloads a speech model once, then writes the text on your device and marks who spoke. By default the summary is written there too. You can connect an AI service of your choice instead; your text then goes to that service.'],
      ],
      tried: [
        'We tried the Windows app (1.0.38) with a 38-second Korean test recording read by a computer voice. All 164 letters and digits were right; four spaces and two commas differed from the script.',
        'It took about 89 seconds on our laptop, with other programs running. The speech model is an 834 MB download.',
        'The app went online to download models and to look for updates. We could not rule out every other connection.',
        'A clean computer voice is the easiest case. We have not tested the C1 itself yet, and will add that here.',
      ],
      together: 'The app saves notes as Markdown, Word or PDF and sound as WAV. Filee converts those on your computer as well: [WAV to MP3]({wav}) for a smaller file, or [Markdown to PDF]({md}) to send your notes.',
    },
  },
  ko: {
    title: '후원사: Filee를 후원하는 곳 | Filee',
    description: 'Filee를 후원하는 회사와 무엇을 후원받았는지, 그 제품이 어떻게 작동하는지 소개해요. 제품을 받은 경우에는 기기 제공이라고 표시해요.',
    crumb: '후원사',
    h1: '후원사',
    lead: 'Filee를 후원하는 회사와, 각각 무엇을 후원받았는지 그대로 적었어요.',
    sponsor: '후원사',
    kinds: { device: '기기 제공' },
    visit: '{name} 사이트 보기',
    become: 'Filee 후원하기',
    howTitle: '이렇게 작동해요',
    triedTitle: '직접 써 봤어요',
    togetherTitle: 'Filee와 함께 쓰기',
    rulesTitle: '태그의 뜻',
    rules: [
      '**후원사**: 돈이나 제품으로 Filee를 후원하는 회사예요.',
      '**기기 제공**: 돈이 아니라 제품을 무료로 받았다는 뜻이에요.',
      '소개 글은 저희가 직접 써요. 회사가 자기 제품에 대해 밝힌 내용은 그렇다고 적어요.',
      '후원사는 Filee의 기능에 관여하지 않고, Filee에는 광고가 없어요.',
    ],
    onemira: {
      lead: 'OneMira(원미라)는 책상 위에 두는 작은 알루미늄 녹음기 C1을 만드는 회사예요. OneMira는 녹음한 대화를 서버로 보내지 않고 내 컴퓨터나 휴대폰에서 글로 바꾼다고 설명해요.',
      facts: [
        ['회사', 'OneMira Digital Intelligence Technology (Hongkong) Co., Limited'],
        ['제품', 'AI 녹음기 OneMira C1 (60 × 64 × 20mm, 85g)'],
        ['후원받은 것', 'C1 1대를 무료로 받았어요 (2026년 12월)'],
        ['링크', '일반 링크예요. 구매하셔도 저희가 받는 수수료는 없어요.'],
      ],
      how: [
        ['눌러서 녹음', 'C1은 휴대폰이나 컴퓨터 없이 혼자 녹음해요. 녹음하는 동안 윗면이 돌아가서 함께 있는 사람도 녹음 중인 걸 알 수 있어요. OneMira는 한 번 충전으로 최대 45시간 녹음한다고 밝혀요.'],
        ['내 기기로 보내기', '녹음은 블루투스나 USB-C 케이블로 Windows, macOS, iPhone, Android의 OneMira 앱에 옮겨요.'],
        ['글과 노트로 정리', '앱이 음성 인식 모델을 한 번 내려받은 뒤, 내 기기에서 말을 글로 바꾸고 누가 말했는지 구분해요. 요약도 기본 설정에서는 기기 안에서 만들어요. 원하는 AI 서비스를 직접 연결할 수도 있는데, 이때는 글이 그 서비스로 전송돼요.'],
      ],
      tried: [
        'Windows 앱(1.0.38)에 컴퓨터 목소리로 읽은 38초짜리 한국어 음성을 넣어 봤어요. 164글자가 모두 맞았고, 띄어쓰기 4곳과 쉼표 2개만 대본과 달랐어요.',
        '다른 프로그램이 켜진 노트북에서 약 89초가 걸렸어요. 음성 인식 모델은 834MB예요.',
        '앱은 모델을 내려받고 업데이트를 확인할 때 인터넷에 접속했어요. 그 밖의 접속이 전혀 없다는 것까지 확인하지는 못했어요.',
        '잡음 없는 컴퓨터 목소리는 가장 쉬운 조건이에요. C1 기기는 아직 시험하지 않았고, 써 본 뒤 여기에 추가할게요.',
      ],
      together: '앱은 노트를 Markdown, Word, PDF로, 소리는 WAV로 저장해요. 이 파일들도 Filee에서 내 컴퓨터로 바로 변환할 수 있어요. 용량을 줄이려면 [WAV를 MP3로]({wav}), 노트를 보내려면 [Markdown을 PDF로]({md}) 바꿔 보세요.',
    },
  },
};

function entry(t, x, e) {
  const own = x[e.id];
  const together = own.together.replace('{wav}', SITE + paths.convert(t, 'wav-to-mp3')).replace('{md}', SITE + paths.convert(t, 'md-to-pdf'));
  return `<article class="sponsor-entry" id="${e.id}">
      <div class="sponsor-top" data-reveal>
        <div>
          <p class="tags"><span class="tag tag-optional">${escape(x.sponsor)}</span><span class="tag tag-builtin">${escape(x.kinds[e.kind])}</span></p>
          <h2>${escape(e.name)}</h2>
          <p class="lead">${escape(own.lead)}</p>
          <p class="cta"><a class="btn btn-ghost" href="${escape(e.url)}" rel="sponsored noopener" target="_blank"><span>${escape(x.visit.replace('{name}', e.name))}</span></a></p>
        </div>
        <table class="engine-table sponsor-facts"><tbody>${own.facts.map(([name, text]) => `<tr><th scope="row">${escape(name)}</th><td>${escape(text)}</td></tr>`).join('')}</tbody></table>
      </div>
      <h3>${escape(x.howTitle)}</h3>
      <ol class="steps">${own.how.map(([name, text], i) => `<li class="step" data-reveal style="--i:${i}"><span class="step-number">${i + 1}</span><h4>${escape(name)}</h4><p>${escape(text)}</p></li>`).join('')}</ol>
      <div class="sponsor-notes">
        <div class="details-copy" data-reveal><h3>${escape(x.triedTitle)}</h3><ul class="checks">${own.tried.map(p => `<li>${icon('info')}<span>${escape(p)}</span></li>`).join('')}</ul></div>
        <div class="details-copy" data-reveal><h3>${escape(x.togetherTitle)}</h3><p>${md(together)}</p></div>
      </div>
    </article>`;
}

export function renderSponsorsPage(t, languages, assets) {
  const x = TEXTS[t.lang] ?? TEXTS.en;
  const alternates = alternatesOf(languages, paths.sponsors);
  const crumbs = breadcrumbs(t, [
    { name: t.common.home, path: paths.home(t) },
    { name: x.crumb, path: alternates[t.lang] },
  ]);
  const main = `
  <section class="page-hero page-hero-wide">
    <div class="page-hero-copy">
      ${crumbs.html}
      <h1>${escape(x.h1)}</h1>
      <p class="lead">${escape(x.lead)}</p>
    </div>
  </section>

  <section class="section section-tight">
    ${ENTRIES.map(e => entry(t, x, e)).join('\n    ')}
  </section>

  <section class="section section-tight" id="tags">
    <div class="details-copy" data-reveal>
      <h2>${escape(x.rulesTitle)}</h2>
      <ul class="checks">${x.rules.map(p => `<li>${icon('check')}<span>${md(p)}</span></li>`).join('')}</ul>
      <p class="cta"><a class="btn btn-primary" href="${sponsorUrl(t)}" rel="noopener"><span>${escape(x.become)}</span></a></p>
    </div>
  </section>

  ${downloadCard(t, { title: t.download.title, text: fill(t.download.text, vars(t.lang)), button: t.download.button })}`;
  const page = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: x.title,
    description: x.description,
    url: SITE + alternates[t.lang],
    inLanguage: t.htmlLang,
  };
  return renderDocument({ t, languages, assets, title: x.title, description: x.description, alternates, jsonLd: [page, crumbs.ld], main });
}
