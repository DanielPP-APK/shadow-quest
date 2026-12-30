// The helmet that comes with each armor. art is [width, colours, rows] with the two class colours first; left and top place
// it on the hero, counted from the corner of the hero's art. Rows are joined with '/'.
export const HAT_ART = {
  a1: {
    left: 0, top: -3, colors: '0a090e 1e1210 3a201a 5c3424 80502f a57444',
    width: 19, rows: '...........c/.......cccchcc/......chhhhhhhc/.....chhhhhhhggc/....chhhhhhhhffec/...chhhhghgggfggec/...chhhgfgfeefffdc/...ccccccccccccccc/...caaaaaaaaaaaaaac/..cacaaaaaaaaaaaabc/.caaacccccccccfccc/caaabc........f/caabc/.cabc/.cac/..c',
  },
  a2: {
    left: 1, top: -4, colors: '0a090e 121218 160d0a 25232a 2c1a13 3b3a44 472b1e 5b5c68 80502f 8a8c96',
    width: 20, rows: '........cc/......ccljccc/.....cllljllhc/....clllljllhc/....clldljjjhhc/....cljjjjjddfc/...ccacccccccccc/..clakkkkkkkkkkkc/.cllljjjjjjjjjjjjcc/cllhhdhhhhhhhhhhhhfc/chfdddddddddddddddc/.ccccccccccccccccc/..ciigc/...cigc/...cggc/....cec/.....c',
  },
  a3: {
    left: 2, top: -6, colors: '0a090e 0d0c18 1c1a30 302d4c 3a2c22 3a3128 4c4870 6b5d48 6d5a42 9a8b6e a8946e a970e0 c9c1a8 d8c8a0 e6dfc8 f2ead0',
    width: 20, rows: '..c.....c/.cpc...cmc/.cmmc..cmc/..cmmc.cmkc/..ckkgcckgc/...cgcqqccoc/...ccqqqoqolcc/..ccqqoooooollcc/.ccqqqooooccloqoc/.cqolllloccncoqooc/cicjhjjjllcclloollc/ciicchhhjjhhhjjjjcjc/ciiffcccjhhhhhhhhhhc/ciifdddccrcrcrcrcrc/ciiaddc..r.r.r.r.r/ciiddc/cifadc/.ceda/..cc',
  },
  a4: {
    left: -2, top: -8, colors: '08070b 0a090e 15131a 17110f 1a0402 26232c 3a2c22 3c3845 5c5768 6d5a42 8a2008 a8946e d8c8a0 ff8a1e ffe07a',
    width: 24, rows: '......................d/.d...................dod/dod..................dnd/dnd..................dnd/dnd.................dold/dond......aa........doid/dnld.....abbbddd.dddonfd/dlnnddddddkkkkkjdooonfd/.dlnooondkkkkkkdoonlffd/..dlnnnnldkkkkkdnlifdd/...diilifdkkkkjjdifd/....ddifkkkkjhjjjdded/.....ddkkjjjjhhhjhecd/.....dkkkjjjjjjhhhecd/.....dkkkjjgpggggggpd/.....dkjjjjggqpggpqgd/.....dkjjhhhhhhdccccd/.....dkjheeeeeedcccd/.....dhecccccmcdcmd/......decccccmcdcmd/.......ddddddddddd',
  },
  a5: {
    left: -4, top: -6, colors: '050308 08070b 0a090e 15131a 26232c 2c1f0e 3c3845 4f3a18 5c5768 80652d b08f45 dcc478 ff2a2a',
    width: 24, rows: '......eeeeee....e/....eeaaaaaeee.ene....e/...eaaaeaaenmeeenme..ene/...eaaeneaenmmennle.enle/..eaabenmennmmnnmmmenmhe/.eaabeemnnnmmmmmmmmnmje/.eaabeellmlllllololljhe/eaabe..ejjhhhhhhhhhhhhe/eabe...eeeeeeeeeeeeeeee/eabe...ekkkkiiiiimggdde/.ee....ekkkiiiiigmgfdde/.......ekkkiillllllllle/.......ekkkiiccocmcocce/.......ekkiiiccccmcccce/.......ekiiiiicggmffcde/.......ekigggggcgmfcdde/.......eigffffcffmddcde/.......egddddddddmdddde/........eeeddddddmeeee/...........eeeeeee',
  },
  a6: {
    left: 0, top: -8, colors: '0a090e 256a86 28104a 3a3128 56b4cc 5a2c90 5af0ff 6b5d48 9a5cd8 9a8b6e c4f6ff c9c1a8 e6c4ff e6dfc8',
    width: 21, rows: '.......c.....c/......coc...cmc/......ckc...cgc/.c....coc...cgc....c/cmc...cokc..cgc...ckc/.cmc..cohc.cmgc..coc/.cmgc.cokccccdc.cokc/.cgggccccppppcccokec/..cggcpppppppnnckhc/..cdcppapppppnllcec/...cpaabbpppnnnljc/...capbpppnnnnljfc/..cpbbpnnpnnllljfc/...cnppnnnccnlccfc/...cnppnncciclcicc/...cpnnnncccclcccc/...cpnnlllllllfffc/...cpnljjjjjjcffc/...cljffffffffffc/....cjfffcfcfcfc/.....cccccccccc',
  },
  a7: {
    left: -5, top: -8, colors: '04060a 0a090e 121c28 1e4a70 24364a 40586e 4a90b8 5af0ff 6a7c88 7890a2 a0d8ec a8b8c0 dce6ea ffffff',
    width: 31, rows: '....d.....................d/.d.dpd...................dpd.d/dmddpd...................dmddmd/.dmdpmd.................dpidmd/..dmddd.................dddmd/...dmpmd.....dddddd....dppmd/....dmidd...dlllllmd..ddmid/....dddmmdddllllllmhddppddd/.....diimmdlllllllmhhdmifd/......ddidlllllllhmhggddd/........dllllllhhhmhggd/........dllallhhhhmhgggd/........dlallhhhhhmggeed/........dlalhhccccmccccd/........dlllhhccccccccd/........dllhhhhcjpccjpd/........dhhhghgcccccccd/.......dodddggggccccced/......doooondddddddddd/......dnoooonooooooood/.......dknknnooonooond/........dddkknonknonkd',
  },
  a8: {
    left: -1, top: -13, colors: '050308 0a0610 0a090e 0d0716 140a1e 1b0e2b 301a45 4b2a68 6d4392 7a34b8 c46bff c9c1a8 ffffff',
    width: 23, rows: '...eeee/..ekkjjee/.ekjkkjjje/..ehikkjjie/...eijjjihhe/....eijjlhie/.....ekkjiihe/.....ekkjjlie/.....ejijjiihe/......ejjjihhe/......ejjljiiie/......ejjkjiiie/......ekkjjiilie/......ekkkjjjihe/.....ekaaaanaaahe/....eeeaaaannaaaee/...ekkkkkkkkkkkkkjeee/..ekkkjjjjjjjjjjjjkkje/.ekkjiiiiiiiiiiiiiiiihe/ekkiihfffffffffffffffe/eihfffeeeeeeeeeeeeeee/.eeeeeggddddmoddmoe/....eggdddddddddcce/....egdccccccccccce/....edccccccccccee/.....eeeeeeeeeee',
  },
  a9: {
    left: -3, top: -11, colors: '07060b 0a090e 15121a 17110f 1a0004 28232f 2c1f0e 3a2c22 443c4e 4f3a18 6d5a42 80652d a8946e b08f45 d8c8a0 dcc478 f2ead0 ff2a48 ffd0d0',
    width: 27, rows: '..d.....................d/.dqd...................dqd/.dod...................dod/.dod...................dod/dqmd...................dqmd/dqmd........d...d......dqmd/dqjd...d...drd.drd.....dqjd/dqjd..drd.drpddrpd..d..dqjd/dqmd..drpddrppdrpnddrd.dqjd/domd..dpppdrpprrpndrnd.dqjd/dmood..dprrrpppppprplddqofd/.dooodddppnnnnttnnnlidqqjd/.dmooqqdnliiiiiiiiiidqqjfd/..dmmodkdddddddddddddmjfd/...djjdkkkkkhhhhhhheedfd/....dddkkkkhhhhhhhhecdd/......dkkkhhghhhhhecgd/......dkakhhgtgghegtgd/......dkakhhgguhhetucd/......dkahhhhhhheeccd/......dhhaeheeeeeeccd/......deeeeesesescscs/.......dccccscccsccds/........ddcccccccccd/..........ddddddddd',
  },
};
