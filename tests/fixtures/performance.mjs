export function performanceGedcom(connected = false) {
  const lines = ['0 HEAD', '1 SOUR FamilyOS benchmark', '1 GEDC', '2 VERS 7.0'];
  for (let branch = 0; branch < 25; branch++) {
    for (let number = 0; number < 40; number++) {
      lines.push('0 @I' + branch + '_' + number + '@ INDI',
        '1 NAME Person ' + number + ' /Branch ' + branch + '/',
        '1 BIRT', '2 DATE ' + (1840 + number * 3));
    }
    for (let family = 0; family < 13; family++) {
      const member = number => '@I' + branch + '_' + number + '@';
      lines.push('0 @F' + branch + '_' + family + '@ FAM',
        '1 HUSB ' + member(family * 3), '1 WIFE ' + member(family * 3 + 1),
        '1 CHIL ' + member(family * 3 + 2), '1 CHIL ' + member(family * 3 + 3));
    }
  }
  if (connected) {
    for (let branch = 1; branch < 25; branch++) {
      lines.push('0 @JOIN_' + branch + '@ FAM', '1 HUSB @I0_0@', '1 CHIL @I' + branch + '_0@');
    }
  }
  return lines.concat('0 TRLR').join('\n');
}
