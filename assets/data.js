/* Question-paper folders. To add or change a folder, edit this list only.
   scheme: "Autonomous" | "Non-Autonomous"   level: "UG" | "PG" */
(function () {
  var D = "https://drive.google.com/drive/folders/";
  var A = "Autonomous";
  var N = "Non-Autonomous";

  window.PAPERS = [
    /* ---------- Autonomous: UG ---------- */
    { id: "ug-ba-a",    name: "BA",                    full: "Bachelor of Arts",                scheme: A, level: "UG", area: "Arts",                  url: D + "1byZv4My2lfnVXfoqYuRnTV7uMHKNqqrl?usp=drive_link" },
    { id: "ug-bcom-a",  name: "BCom",                  full: "Bachelor of Commerce",            scheme: A, level: "UG", area: "Commerce & Management", url: D + "1rj4QrNg-PlXMJPdOX9C1xv3lZBVOPEw6?usp=sharing" },
    { id: "ug-bba-a",   name: "BBA",                   full: "Bachelor of Business Administration", scheme: A, level: "UG", area: "Commerce & Management", url: D + "1J4dYtwugf9GQyqFIjVSkZ7K6mkD0zm6U?usp=sharing" },
    { id: "ug-bca-a",   name: "BCA",                   full: "Bachelor of Computer Applications", scheme: A, level: "UG", area: "Computer Science",     url: D + "15jjrCtOBRh18sCKt2BHgwjbZ4lQ9udW3?usp=sharing" },
    { id: "ug-bsc-ls-a",name: "BSc Life Science",      full: "Bachelor of Science",             scheme: A, level: "UG", area: "Science",               url: D + "1AVXQ8MrLWf85Ym1IFwULEpZG6RBZy9o6?usp=sharing" },
    { id: "ug-bsc-ps-a",name: "BSc Physical Science",  full: "Bachelor of Science",             scheme: A, level: "UG", area: "Science",               url: D + "1_JglakwCTJb4V-CfK_irMTbd3nEP_eyF?usp=sharing" },
    { id: "ug-common-a",name: "UG Common",             full: "Papers common to all UG programmes", scheme: A, level: "UG", area: "Common",             url: D + "1XrLJQNZ90w7sbh6DyZ1I0rAxz4t707uH?usp=sharing" },

    /* ---------- Autonomous: PG ---------- */
    { id: "pg-mcom-a",  name: "MCom",                  full: "Master of Commerce",              scheme: A, level: "PG", area: "Commerce & Management", url: D + "1QlC952nIzbeYzH8qJNiTSHqInxZHTpUC?usp=sharing" },
    { id: "pg-mba-a",   name: "MBA",                   full: "Master of Business Administration", scheme: A, level: "PG", area: "Commerce & Management", url: D + "13AbLip7QQ9wdm05KEsAJsF0GJAMtHg9O?usp=sharing" },
    { id: "pg-mca-a",   name: "MCA",                   full: "Master of Computer Applications", scheme: A, level: "PG", area: "Computer Science",      url: D + "10cE41btTP1gqP9PT8jubE9shv8NGBz9k?usp=sharing" },
    { id: "pg-msc-chem-a", name: "MSc Chemistry",      full: "Master of Science",               scheme: A, level: "PG", area: "Science",               url: D + "1vyMsGsJOcIbpoyxOc43dFiY5Hm9jVK5z?usp=sharing" },
    { id: "pg-msc-bt-a",   name: "MSc Biotechnology",  full: "Master of Science",               scheme: A, level: "PG", area: "Science",               url: D + "1BsjZWsra2f5aT-e1H7b3preqfOFjU_aO?usp=sharing" },
    { id: "pg-msc-bc-a",   name: "MSc Biochemistry",   full: "Master of Science",               scheme: A, level: "PG", area: "Science",               url: D + "1l9gxwSFmtBozeM8SaPa0KwzQ6UbkzLq8?usp=sharing" },
    { id: "pg-msc-mb-a",   name: "MSc Microbiology",   full: "Master of Science",               scheme: A, level: "PG", area: "Science",               url: D + "1fK2SywpCSzGsUED0SF9HvoZyjDyIHEWN?usp=sharing" },

    /* ---------- Non-Autonomous: UG ---------- */
    { id: "ug-ba-n",    name: "BA",                    full: "Bachelor of Arts",                scheme: N, level: "UG", area: "Arts",                  url: D + "1iV33hNC8fszY4rtWcDPVMPCM5dPPZ7KJ?usp=drive_link" },
    { id: "ug-bcom-n",  name: "BCom",                  full: "Bachelor of Commerce",            scheme: N, level: "UG", area: "Commerce & Management", url: D + "1AFeqsdZDUWuaHmwBIt62lDV7Ef6sjoxC?usp=sharing" },
    { id: "ug-bba-n",   name: "BBA",                   full: "Bachelor of Business Administration", scheme: N, level: "UG", area: "Commerce & Management", url: D + "1y4C-lI5gz_myrLQVeLprP_vGN115Rtgr?usp=sharing" },
    { id: "ug-bca-n",   name: "BCA",                   full: "Bachelor of Computer Applications", scheme: N, level: "UG", area: "Computer Science",     url: D + "12akh1XsYJhaicAdKbN9YiTT8mzrVrUgE?usp=drive_link" },
    { id: "ug-cbbmg-n", name: "BSc CBBMG",             full: "Bachelor of Science",             scheme: N, level: "UG", area: "Science",               url: D + "1sHuonIVED89e6bm1sWqDf6VN6ck0-l9j?usp=drive_link" },
    { id: "ug-bsc-cs-n",name: "BSc Computer Science",  full: "Bachelor of Science",             scheme: N, level: "UG", area: "Computer Science",      url: D + "1bFrMl1FBkMoc9bRJGZC9XWNvVAkuOtII?usp=sharing" },

    /* ---------- Non-Autonomous: PG ---------- */
    { id: "pg-mcom-n",  name: "MCom",                  full: "Master of Commerce",              scheme: N, level: "PG", area: "Commerce & Management", url: D + "1hWER4jmoI_gt3Nsym4orEn225jFQVmh5?usp=sharing" },
    { id: "pg-mba-n",   name: "MBA",                   full: "Master of Business Administration", scheme: N, level: "PG", area: "Commerce & Management", url: D + "19Ct79Umq235A5SDk_wCX_j-X8SW-uE5Y?usp=sharing" },
    { id: "pg-msc-chem-n", name: "MSc Chemistry",      full: "Master of Science",               scheme: N, level: "PG", area: "Science",               url: D + "1GjCxRnlUUkubiIIpOciCAvkcfrluexmV?usp=sharing" },
    { id: "pg-msc-bt-n",   name: "MSc Biotechnology",  full: "Master of Science",               scheme: N, level: "PG", area: "Science",               url: D + "1ljwddjwJ08LypLvwzmNkTkygk6xfvSb6?usp=sharing" },
    { id: "pg-msc-bc-n",   name: "MSc Biochemistry",   full: "Master of Science",               scheme: N, level: "PG", area: "Science",               url: D + "1byvaqyfOVRnUbC1KF0MDabqommW881cW?usp=sharing" },
    { id: "pg-msc-mb-n",   name: "MSc Microbiology",   full: "Master of Science",               scheme: N, level: "PG", area: "Science",               url: D + "1VT5pqhrMZgbO9ZFdrWJI-PqF6N1RNS8q?usp=sharing" }
  ];
})();
