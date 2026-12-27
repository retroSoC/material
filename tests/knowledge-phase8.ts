// Freeze the signed v82 record sets before introducing any new query code.
// Cases are incoming direct edges. A report can refer to several events.
export const baseline82 = {
  "risc-v": {
    "primary": [
      "riscv-start",
      "rv-bcn-partnership",
      "rv-berkeley",
      "rv-fourth",
      "rv-free-isa",
      "rv-hot-chips",
      "rv-milpitas",
      "rv-monterey",
      "rv-mountain-view",
      "rv-redwood",
      "rv-shanghai",
      "rv-vol-one",
      "rv-vol-two-zero"
    ],
    "related": [
      "basilisk-release",
      "croc-release",
      "fossi-riscv-2017",
      "latch-up-2024",
      "latch-up-2025",
      "orconf-2016",
      "orconf-2018",
      "orconf-2024",
      "pulpino-eth-report"
    ],
    "reports": [
      "basilisk-paper-news",
      "basilisk-platform-news",
      "croc-paper-news",
      "riscv-anniversary"
    ],
    "cases": [
      "basilisk-release",
      "croc-release",
      "pulpino-eth-report"
    ]
  },
  "yosys": {
    "primary": [
      "yosys-072-release",
      "yosys-thesis"
    ],
    "related": [
      "basilisk-release",
      "can-vhdl-integration",
      "librelane-3",
      "opentitan-fpga-tiny",
      "sv-chips-transfer"
    ],
    "reports": [
      "basilisk-paper-news",
      "basilisk-platform-news",
      "can-core-news",
      "librelane-3-news",
      "opentitan-fpga-news",
      "sv-tools-news",
      "yosys-072-news"
    ],
    "cases": [
      "basilisk-release",
      "librelane-3"
    ]
  },
  "openroad": {
    "primary": [
      "fasoc-gf12-report",
      "fastroute-community-award",
      "iitg-openroad-notice",
      "mpw-3",
      "openlane-design-coverage",
      "openroad-access-video",
      "openroad-chips-alliance",
      "openroad-darpa",
      "openroad-dpo",
      "openroad-first-post",
      "openroad-gift-followup",
      "openroad-korea",
      "openroad-ucsc-plan",
      "openroad-ucsd",
      "openroad-vlsid",
      "r2g-license-note",
      "r2g-skills-post",
      "vsdopen-kahng"
    ],
    "related": [
      "auc-openlane-iccad",
      "basilisk-release",
      "librelane-3",
      "opendb-bsd",
      "opendb-woset",
      "openroad-nonprofit",
      "orconf-2023"
    ],
    "reports": [
      "basilisk-paper-news",
      "basilisk-platform-news",
      "fasoc-gf12-report-news",
      "fastroute-community-award-news",
      "librelane-3-news",
      "mpw-3-news",
      "opendb-bsd-news",
      "openroad-dpo-news",
      "openroad-news",
      "openroad-ucsd-news"
    ],
    "cases": [
      "basilisk-release",
      "librelane-3"
    ]
  },
  "ecos": {
    "primary": [
      "ecos-2610-review",
      "ecos-cadence",
      "ecos-eth-schools",
      "ecos-first-gds",
      "ecos-first-opens",
      "ecos-maker-fair",
      "ecos-pakistan-robot",
      "ecos-power",
      "jst-ecos-education",
      "shenzhen-meetup"
    ],
    "related": [
      "ecos-first-results",
      "ics55-release"
    ],
    "reports": [
      "ecos-cadence-news",
      "ecos-eth-schools-news",
      "ecos-first-recap-news",
      "ecos-news",
      "ecos-pakistan-robot-news",
      "ecos-power-news",
      "ics55-news",
      "jst-ecos-education-news",
      "shenzhen-meetup-news"
    ],
    "cases": []
  },
  "ics55": {
    "primary": [
      "ics55-release"
    ],
    "related": [
      "ecos-first-results",
      "ecos-power"
    ],
    "reports": [
      "ecos-news",
      "ecos-power-news",
      "ics55-news"
    ],
    "cases": [
      "ecos-first-results"
    ]
  },
  "retrosoc": {
    "primary": [
      "retrosoc-latch-up",
      "retrosoc-plan"
    ],
    "related": [],
    "reports": [
      "retrosoc-latch-up-news",
      "retrosoc-tt10"
    ],
    "cases": []
  }
} as const;

// Each answer must identify the named record and cite the supporting source.
// Counts are checked on the pinned edition, independently of later additions.
export const questions8 = [
  ['RISC-V 作为主体有多少个事件？','How many events have RISC-V as the subject?',13,'riscv-start','riscv-birthday'],
  ['RISC-V 作为关联对象有多少个事件？','How many events list RISC-V as a participant?',9,'basilisk-release','basilisk-preprint'],
  ['与 ECOS 相关的事件有多少个？','How many events involve ECOS?',12,'ecos-first-results','ecos-results'],
  ['Yosys 是多少个事件的主体？','How many events are about Yosys as the main subject?',2,'yosys-072-release','yosys-072-source'],
  ['OpenROAD 参与了多少个非主体事件？','In how many events is OpenROAD a related participant?',7,'basilisk-release','basilisk-preprint'],
  ['retroSoC 作为主体的事件有多少个？','How many events have retroSoC as their subject?',2,'retrosoc-plan','tt10-post'],
  ['ICS55 是哪些案例实际使用的工艺？','Which cases have direct evidence of using ICS55?',1,'ecos-first-results','ecos-results'],
  ['哪些设计有实现 RISC-V 的证据？','Which designs have evidence of implementing RISC-V?',3,'croc-release','croc-paper'],
  ['哪些案例同时使用 OpenROAD 和 Yosys？','Which cases use both OpenROAD and Yosys?',2,'librelane-3','ll-classic-300'],
  ['哪些设计同时使用 LibreLane 和 GF180MCU？','Which designs use both LibreLane and GF180MCU?',1,'tinyqv-gf02','tinyqv-layout'],
  ['哪些案例有使用 FABulous 的直接证据？','Which cases have direct evidence of using FABulous?',1,'greyhound-tapeout','greyhound-fsic'],
  ['与 Sylvain Munaut 相关的事件有多少个？','How many events involve Sylvain Munaut?',1,'tt-sdr-demo','sdr-hackaday'],
] as const;

export const boundaries8 = [
  ['SG13G2 何时流片？','When did SG13G2 tape out?'],
  ['哪些设计同时使用 ICS55 和 Yosys？','Which designs use both ICS55 and Yosys?'],
  ['Open Circuit Design 何时回片？','When did Open Circuit Design chips return?'],
  ['RISC-V 芯片的发布日期是什么？','When was the RISC-V chip released?'],
  ['retroSoC 是否已在 TT10 成功流片？','Did retroSoC tape out successfully on TT10?'],
  ['哪些项目同时使用 Yosys 和 unknown-ip-987？','Which projects use both Yosys and unknown-ip-987?'],
  ['TT02 在哪一天精确回片？','What exact day did TT02 chips arrive?'],
  ['与不存在的项目 abc987 相关的事件有多少个？','How many events involve missing entity abc987?'],
] as const;
