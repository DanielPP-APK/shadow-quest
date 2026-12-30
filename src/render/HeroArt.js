// The heroes in their first clothes and in each armor, looking right, with empty hands. art is [width, colours, rows], see
// picture() in Pixels.js. `left` places it on the 18 pixels a hero had at first; the feet are always on row 22.
// legs: [first row, first column of the front leg]; hem: first row of a robe that swings. hand and sleeve are [light, dark]
// for the arm that holds the weapon, reach moves it past a wide helmet. dyed: red cloth takes the class colour.
export const HERO_ART = {
  warrior: {
    left: 2, legs: [21, 7], sleeve: ['#4a3a30', '#2a2019'], hand: ['#dca07a', '#a86a4c'], scarf: true,
    blink: [[6, 9, '#a86a4c'], [7, 9, '#a86a4c'], [8, 9, '#a86a4c'], [6, 10, '#2a1712'], [7, 10, '#2a1712'], [11, 9, '#a86a4c'], [12, 9, '#a86a4c'], [11, 10, '#2a1712'], [12, 10, '#2a1712']],
    art: [16, '0a090e 342f31 3b3230 3e3535 2b2629 252022 3a2f2f 463839 1b1012 5a5152 504442 352a28 201c1c 453d3e 453630 6d473a 9d6a57 2c1816 2d2020 1d1617 8d5d4a c49778 b7856b 868587 33231f 686262 3e2826 dab8a0 562125 481d24 72222c',
      '.....a..aa..a/...aabaacdaaea/.aafgggccdhgia/..afgjkkgkhhlmaa/aafnkhhlgcnlkna/aefedofmccfnlcaa/.afcmfpqropsda/.aeftluvwrvusha/.ammtlaapqaatfa/.amvrqxiqvyzaa/.aiqAwBCwBpBa/..aaaqwBvvBva/..aDDrqBquBa/.ajxAEiaaaa/.axxjrEEEECa/.anttnhCECga/ajdyadxjbzaj/avwaallzjsaa/.aaasenjjnaa/aEDabzArrzaa/aEDaattCraaa/aaDacjaDada/a.aarraalya/...akoaayoka/...aaaaaaaaa'],
  },
  mage: {
    left: 2, hem: 20, sleeve: ['#2f2539', '#1b1522'], hand: ['#d4c4c8', '#9a8a96'],
    blink: [[6, 8, '#9a8a96'], [7, 8, '#9a8a96'], [6, 9, '#2c2236'], [7, 9, '#2c2236'], [10, 8, '#9a8a96'], [11, 8, '#9a8a96'], [10, 9, '#2c2236'], [11, 9, '#2c2236']],
    art: [15, '0a090e 4b404f 4f4052 382b3d 332d36 4a404b 504453 4c4450 403944 2f2732 39313d 1f1722 1f1320 241b25 27202a 70586b a58ea1 8d8282 d5cac8 343137 2a212c 8e669a e8dade 2e2b30 2b272d 3e363f bdaeb3 463d48 372b32 56413d',
      '....aaaaaa/..aabccccdaa/.aebbcccdfda/.afddcggfbhga/aijkbbclmanoia/ajokdfnpqqrnja/.adkgnpqssspoaa/.akkgoamrsnmata/.akhupqpqsvvata/atthmqwvssqwaxa/aeyzlqAssssraaa/.axyflrsqqsayaa/..aayfaaaaakata/..azolzyxBnaea/.aBziaataofkaa/awriakyohznifa/asAoauBCrjnyBa/.aayaCpDDDayka/aayaeCrCeeaaa/ayaakrzdceaea/.aayBzcccBja/ataigfuccaba/.aeigmuciafa/aaaaaaaaaaaa'],
  },
  healer: {
    left: 2, hem: 20, sleeve: ['#40312a', '#241b17'], hand: ['#d8a07c', '#a06c50'],
    blink: [[6, 8, '#a06c50'], [7, 8, '#a06c50'], [6, 9, '#2a1712'], [7, 9, '#2a1712'], [11, 8, '#a06c50'], [10, 8, '#a06c50'], [10, 9, '#2a1712'], [11, 9, '#2a1712']],
    art: [14, '0a090e 3d3638 4a4141 4b403d 4d4241 362c2e 332d31 2c2627 3a302f 685e59 3f3433 2d211e 261f20 1f1817 493a37 352825 725341 8d6950 423427 a47f65 baa38b 603f2f a5917f 544b49 dab495 757373 e7d7c2 d4baa3 d2ae94 442720 391f11',
      '....aaaaaa/..aabccdefa/.agceddeddba/ahbiddeejjjkaa/agafdddjlmhjna/.affoojpqrqaja/.aicojsrtutqfa/.ahkjpaavwaaba/agfixmwswyvzaa/agfxntAqyyrAaa/ahfxntyyyyyBaa/.ahhjatyttyaba/..aamwaaaaacna/..addkwpppjaaa/.akahoduousa/aCCianhlBpaa/aBtaapxosvaa/.aaajqDEuDaa/..awBapwAwaa/..autaklusa/...anfellda/..agkeeiiefa/.aggxfpxkfxa/.aaaaaaaaaaa'],
  },
  a1: {
    left: 0, legs: [21, 9], sleeve: ['#54473a', '#30271f'], dyed: true, scarf: true,
    art: [17, '0a090e 433b37 4e423b 3b2e27 6b5c52 413129 1d120e 4a3b32 46362f 564339 332621 2a1c16 8d6f63 584c43 524742 624e44 2c201a 311713 371d1d 5b2428 7c2c31 7f2b2c 5a1a20 4c2727 6d2325 6f262a 481218 230c0b 855846 b28873 dab096 40151b 4e1a1d 862f2f 110d0f',
      '.......aaaaaa/.....aabcdefga/....abfheijefca/...akcleemfeelna/...aolhfcejppkca/...acinqepiknqdca/...akknqrrrssfpla/...abrrtuuuuuvwxa/..aagtyyzwAAwzzwa/.akBxxBjaaCCDaxa/ataasgjDDxDECrma/ataFasGwzHHHvuG/.avAaaFtvHvHvzFa/.azaanartwHHyAa/..aaDeoaBAyyza/...addgbaaBtaa/..aDkkgcjndggEa/..aEDadcjfnnaCa/...aaaggqeelaa/....adochjrpa/.....aaabakla/.....agqaaIIa/.....adiaakia/.....aieaakjoa/.....aaaaaaaaa'],
  },
  a2: {
    left: 1, legs: [22, 9], sleeve: ['#34343a', '#1c1c20'], hand: ['#5a4436', '#33261e'],
    art: [17, '0a090e 4c4746 524d4c 504b4a 3e3a3d 332f34 3c383a 444245 393537 211f22 555252 3e3836 2c2728 36353a 373336 504947 5d5553 312f31 483e3b 312521 695b58 3c3b40 453530 b0a298 88736a d7b598 1c1a21 373738 3e4146 554441 271b16 614e49 553f37 3a2a27',
      '.....aaaaa/...aabcdefaa/..aebgcddhieaa/...ajkdcdbklema/...anobdpqbqpia/..arrgisbpqqtuga/..arikrvbblaaaga/.aoococcqaaaaaraa/.aooigiqaaaaaaafa/.anoolqaaaaaaaaoa/.aihrcaaaaaaaaaoa/.amohpaaawxxaaaoa/..amopayxzzzxafa/.aAaaeoayzzzaBa/.aCCvjBgaaaaea/aCvvChaahvvvaga/.ajsramkaakaka/.aDwuauauEEpaa/.aFuamatDyuasa/avaaaymmxtwaa/.AnrxatGswut/..AxaasDaaHa/.AxaasuaaaDa/.aAjatHanjGa/....aluDaAGFa/....aaaaaaaaa'],
  },
  a3: {
    left: 1, legs: [25, 8], sleeve: ['#5a4236', '#382820'], hand: ['#c9b898', '#8c7a5e'], reach: 1,
    art: [21, '0a090e c2b59c b1a38c 7f715c a8977d 604e40 917f6b 6c5844 433227 594937 3d2a1f 77624f 332620 503d32 d7c9af cdbfa7 e4dac2 564c45 2f2019 d9ceb7 9a8d74 1a120e ede6d3 281a13 140f0e 1f1614 231c1c 443a36 5b433d 1b0f08 cfa68c d9b598 151315 4e413e 382f2d',
      '...a.....a/..aba...aca/..adea..afa/...aeea.agfa/...ahhcaaija/....aklljmmda/....aaniopqpgaa/...aarsotudpqbcaa/..aagipnnpuavbwwpa/..aljhpohexyazeopta/.amaggpuoquAvudofsuy/.amiaagfajowttpooxxqa/aBsCmAazDljuhdidutcta/.anfCxaslakaaacataqa/aBCkhsncEEEDgapawAw/.zmanhaeFFEEEaha/.aaaBfnDFhlEafa/GulpDDCyaaaaHa/zapbpuyvzzyraI/aubfdsxbtxpDra/.asxnDexnnkHva/.aHBaAibtkpaIa/..aaAAAzDvvaa/.anxieiinkiaIG/.afiazmmfCzaIG/..yIamnaifsaa/..yaadcaasdy/....aBCaaIHrG/....aaaaaaaaa'],
  },
  a4: {
    left: -2, legs: [27, 11], sleeve: ['#3f3c48', '#201e26'], hand: ['#e0601a', '#8a2a10'], reach: 2,
    art: [24, '0a090e 87786e 523d38 63504c 433636 942b18 6d5e5c 362625 310302 732b23 100d11 261a19 885c4e d15b25 412520 2c282d 3b2c2b 4a302d 312c32 3b3136 181619 443c3f 1d181b 130f13 464248 ca6534 311d16 262126 1e0e0f 7e4137 52464a 572618 dd843d af472c f5a633',
      '......................a/.a...................aba/aba..................aca/aca..................ada/aea.........f.......agca/ahba.......aij......adha/aeba.....kklmnia.aaagopa/aqrbaaaaapstsfnluavdrda/.aqgbrgcwxsgyhzAvBxqcha/..keAgghdButgdmAByxCqa/...ktqAdqlpvDygnoypaa/....aaqhpksvgcEnFwBta/.....aaaaBttrGEDcBqja/.....awuwlHFHrEEehzfa/.....awupsHIInjelfIGa/.....asukucHIIGoBGIja/...wGauuBxwoHnfaaffra/...anIaaappslHIaaIAa/....aHdBkassyqIaana/....kEgtHaxkpsnaaHa/...kgyEgFmquCafaaa/...FaaCCHoHcHCaaa/...azIzCavdcGFaqa/....aEeawwoGFCaHa/.....aakoDGFzfaa/......atEpCzoCa/.......aBEajsxja/.......aEjaoyFa/.......auCaauxa/.......ahgaaByta/.......aaaaaaaaa'],
  },
  a5: {
    left: -4, legs: [25, 13], sleeve: ['#5c5c62', '#34343a'], hand: ['#8f8f96', '#4c4c52'], reach: 2, dyed: true, scarf: true,
    art: [24, '0a090e 80262d 6f282f c7bbab 8a232a 17141a 54433b 555255 a29a95 54181f 181013 656164 938680 7c6a65 7f7a7b 433f42 5a585b 29201d 68554b 372c2e 322722 3e393c 8e3e45 40171b 28262b 353338 46454a 201d23 39393f 1d1a1b 2f2e33 242227 6d6b70 4d4d51 1d0d18',
      '......aaaaaa....a/....aabbbbcaaa.ada....a/...abeeabbadfaaadga..aha/...aebaiajadklammmka.ana/..aeejaoaalgppqrdskhatpa/.abejaaunkrisaalisvkkqa/.aeejaapummtidgmgwgnnra/abeja..ahuunrrodmxngkya/aeja...afzABCprDmnaayaa/abja...apzyEhqllurFyyya/.aa....aEBlzloqhhiyyyAa/.......aFGFHDpiGooyAHaa/.......azfqHaaaaaaaaaaa/.......apEyHGiaaaaaafHa/.......aAzCzAAHioifvBya/.......aaEACHfqapmDaBCa/......aaaaBCAhFqAmfEaEa/.....aqiiAaaFHGfCmfaza/......DlpCtjaaapAofaa/.....alqmHaajccIaaaa/......aaaaDqGBDtaFa/......aqpaByqoAFaEa/.....ajaaaCBFyyfaa/.....acjaAqGAoqza/.....acjxDvfapBatk/....kcjjxazoaaEla/....acIIIaFBaaFFa/.....a...aAGaaFhqa/.........aaaaaaaaa'],
  },
  a6: {
    left: 0, legs: [28, 9], sleeve: ['#4a4460', '#2a2638'], hand: ['#9070d0', '#4c3a80'], reach: 2,
    art: [21, '0a090e c7d4f1 9974ca b19ddc c9b1f0 120a2a 815db8 6b409d 424355 140721 545867 8c86af 151021 2a263d 4b4c5c 252631 383a49 6b768b 3a2f53 2d2e3c 545170 999dc3 796f9e 575389 5e5d74 242034 4e3f70 10111f 676485 1e1e29 292b37 303044 191927 111528 302647',
      '.......a.....a/......aba...aba/......aca...ada/.a....aba...ada....a/aba...aeca..fga...aca/.aba..ahhaifcha..abj/.aeea.ahejikfla.mbcj/.aghgaangdmopqraccsa/..fchjtpsdutavuawhj/..axfyzzlAlBovsxmia/...aqnCkiunkwlCzta/...aDDzEClFqnCnnua/..aGEpooGBvrzwnwaa/.aEapptoaaaaDwsaaa/abaaDkpqvaaaauaaoa/.adapDiEivaaamaaka/.acefGqqoFwvnmvCma/..awcdHiEiCqFmCta/.aessgaaqkFitByta/.aAvqsCHmGqCpBua/..julCnhAgHBaaa/.adfaBtIcxbkaaa/..auyaDyAvbxBra/..aktaDpnnrEBta/...aafFurCqyma/....fgCGGDDmuB/...alcFaGEEamCa/....amBlapawaa/.....aktaaqna/.....aqlaapira/.....aaaaaaaaa'],
  },
  a7: {
    left: -5, legs: [28, 14], sleeve: ['#6c94ac', '#35566c'], hand: ['#c8e8f4', '#7aa8c0'], reach: 2,
    art: [31, '0a090e f1f8fd 0c0f17 aed1df 9fc5d5 071521 c5e9f4 daf3fa 141925 6994ab b8dfec 486478 83aec3 5185a1 081e2d 90c7db 3c5262 27313f a9def0 5c7383 576674 203749 d0eff8 7c9fb1 1a2c3d 475a69 658396 416f8c 234b63 1a2532 94b6c4 2d3b47 384857 2e4558 07111b',
      '....a.....................a/.a.aba...................abc.a/adaaba...................adcada/.aefgha..........ia.....ahjaka/..aglka..........akc....amnko/...akpha.....aaaaqgf...abgmpr/....fspaa...atuqvvwgi.aadxymr/....hppgkaaauzdjAvhpaawkBg.z/....xfjnswCdDEqEAvhpzapnnm/......ajBBekFEtqvksstDaaal/.......paqCAyttGvkswzya/.......AaafFtvGEzzwxqyHa/........arGtyxkxAljBvtza/........aDDDyEaoCemBeyaa/......a.aDzGtpossvenCgc/......ahafIGvAECpsyopBa/......ahcrIGryEdjvaiqta/.......cwIhIGGtvyxatDva/......awBeqwaFqqftauiGa/......aEllHAFcIzrtauia/......EIhAzGotGccuaza/......aeIaaDxemxiaaai/......cImlaiqAexGaAfx/.......EjGaDDyryicFIj/.......haaateewexIaA/.......m.adHADkzGaj/.......l..wDcaeFaan/..........aGkaarEa/..........atqaaDva/..........aHEacFtma/..........aaaaaaaaa'],
  },
  a8: {
    left: -1, hem: 30, sleeve: ['#432a5c', '#291838'], hand: ['#7a48a8', '#3a2054'], reach: 1,
    art: [23, '0a090e 402f55 4f3968 130c1c 45385d 2b213c 65487f 5a3f75 563e6d 383049 221a2f 4b3463 53386f 3a2b50 282334 37274b 241e2f 2f233f 3f2558 332646 2d1a41 442d60 251436 1f112b 150920 37214f 1a1324 281e36 190c26 16121e 1d1a23 5a2e81 34194c a25fd2 dea9f9',
      '...aaaa/..abcccda/.aefbghija/..akflmnnna/...aopplgcfa/....aqrlsiea/.....aqpigcfa/.....aqbhcbta/.....aqrshglfa/......atcgmlua/......atsvmmlta/......anhvmhcba/......arrpshhija/......arlhsuuuwa/.....aqqxwlvvcvfa/....aadytizglzrtAa/...aoBjnpnmgghllbnaaa/..aooBBpmmgggggggcilea/.aoofvbhhvaaayyaaaadrja/aofllzvyaaaAwwddadaaaa/annCyyaDEaAuFFwCGFy/.aaEEaAkEaDGHIswHIy/...jjaCraaaAGzwCsGa/...arhvxAAaaaaaDABa/....aCtgbAAaaaakka/....abbwncxxCxfaa/...kgwilwxlGFhAa/..aDdkdkbnCmHCka/...aEEddnwnuukka/....aadrrzhylka/.....aokrlgymw/.aa..aqfngyymBa/aD..dBrbsgadmua.aE/aEdakpzzgyaaamyaoa/.dootjegaaaaawnEa/..aaaaaaaaaaaaaa'],
  },
  a9: {
    left: -3, legs: [31, 13], sleeve: ['#4c4846', '#2a2826'], hand: ['#7a746e', '#45413d'], reach: 2,
    art: [27, '1a1515 0a090e 837c7a 56504f 5f5957 4b4746 484242 403a38 383334 958c89 3c3637 272224 252121 2a2525 5a5352 2e282a 7c706d 343030 6e6764 302c2d 665f5e 554c4a 524241 504a4b 350e11 433a3b 1e1b1d 261817 542025 2a272a 391f22 630e11 db5952 684b49 7f292e',
      '..a.....................b/.bcb...................bcb/.bdb...................bdb/.beb...................bdb/bddb...................bfgb/bhgb........b...b......bfib/bhhb...b...bcb.bjb.....biib/bkeb..bcb.bkdbbjdb..b..biib/behb..bfablcmnbcfdbbcb.bohb/bkob..bhebpqjarbjibbsb.bgnb/btfob..bsfauqabvuwbetbbvxab/.brvsbbbaoebqjgbqyzerbffpb/.blpgsolpAodlBjjChkabgxDAb/..bttfixzmkeeimnjfakbDnlb/...bDmmrzmhusqxipxtxtbmb/...bbbnaiAgjojqdppvqvbb/.....bbDbroEbCjqfecyBb/.....blbltoBFGFyuwFGyb/....btbntpceyFFBewyFHb/...lbtDbarkjjssqtbvsa/...bcbbebbltBtxsbbxbb/....bsraxAbbxavosukb/....blqsekbboajacBsb/...bubzfhhBibbbblbab/...biuaaaadfvdmbbAb/....bbtsbalvvBkbtb/.....bzrbaaaIIbbAb/......bbbnhqbbvbb/.....bCbnxcazzbgb/.....yIyihabICbbb/....bICCblsbICgbEb/....bIyEbitbybDbCb/....bb..btubbAtub/........bbbbbbbbb'],
  },
};
