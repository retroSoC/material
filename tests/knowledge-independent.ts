// Expected records and values from the reviewed v68 archive. These questions
// are independent of the original forty pairs at v64.
export const cases = [
  ['ttihp27a', 'SG13CMOS5L', 'SG13CMOS5L', 'TTIHP27a 采用什么工艺？', 'Which process does TTIHP27a use?'],
  ['ttihp26b', 'SG13G2', 'SG13G2', 'TTIHP26b 的工艺是什么？', 'What is the process node of TTIHP26b?'],
  ['ttgf26a', 'GF180MCU D', 'GF180MCU D', 'TTGF26a 用的工艺？', 'Which PDK is listed for TTGF26a?'],
  ['ttsky26b', 'SKY130', 'SKY130', 'TTSKY26b 使用什么工艺？', 'Which process does TTSKY26b use?'],
  [
    'tt03-projects',
    '100',
    '100',
    'TT03 新投稿项目数是多少？',
    'How many new projects were submitted to TT03?',
  ],
  ['tt04-projects', '143', '143', 'TT04 有多少个投稿项目？', 'How many projects were submitted to TT04?'],
  ['tt09-projects', '369', '369', 'TT09 共多少个投稿项目？', 'How many submissions for TT09?'],
  ['tt03-closes', '2023-04', '2023-04', 'TT03 何时截止投稿？', 'When did TT03 close?'],
  ['tt04-closes', '2023-09-08', '2023-09-08', 'TT04 何时截止？', 'When did TT04 close?'],
  ['tt06-opens', '2024-01-30', '2024-01-30', 'TT06 何时开放投稿？', 'When did TT06 open for submissions?'],
  [
    'place-orconf-2012',
    '瑞典',
    'Sweden',
    'ORConf 2012 在哪个国家举行？',
    'Which country hosted ORConf 2012?',
  ],
  ['place-orconf-2019', '法国', 'France', 'ORConf 2019 在哪里举行？', 'Where was ORConf 2019 held?'],
  [
    'place-latch-up-2024',
    '美国',
    'United States',
    'Latch-Up 2024 的举办地？',
    'Which country hosted Latch-Up 2024?',
  ],
  ['opensparc', 'UltraSPARC', 'UltraSPARC', '什么是 OpenSPARC？', 'What is OpenSPARC?'],
] as const;

export const edgeCases = [
  ['insufficient', 'TT10 何时重新开放？', 'When will TT10 reopen?'],
  ['insufficient', 'TT03 具体哪天截止？', 'What exact day did TT03 close?'],
  ['insufficient', 'TT02 具体哪天回片？', 'What exact day did TT02 chips arrive?'],
  ['insufficient', 'TT03 有多少个设计完成制造？', 'How many TT03 designs were fabricated?'],
  ['insufficient', 'TT10 采用什么工艺？', 'Which process did TT10 use?'],
  ['qualified', 'TT02 有回片依据吗？', 'Is there evidence of TT02 silicon return?'],
] as const;
