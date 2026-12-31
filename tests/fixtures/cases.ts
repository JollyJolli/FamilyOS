export const sample551 = [
  '0 HEAD', '1 SOUR FamilyOS tests', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8',
  '0 @A@ INDI', '1 NAME Zoë /Wren/', '2 SURN Wren', '1 NAME Zoe /Vale/',
  '1 BIRT', '2 DATE BET 1901 AND 1904', '2 PLAC São Vicente',
  '1 NOTE <img src="https://familyos.invalid/private" onerror="window.noteRan=true">',
  '2 CONT second line', '2 CONC !', '1 SOUR @S@', '2 PAGE Page 7',
  '1 OBJE', '2 FILE https://familyos.invalid/media',
  '0 @B@ INDI', '1 NAME Zoë /Wren/', '1 FAMC @F1@', '2 PEDI adopted',
  '0 @C@ INDI', '1 NAME Imani /Wren/',
  '0 @D@ INDI', '1 NAME Lina /Mora/',
  '0 @E@ INDI', '1 NAME Dara /Mora/',
  '0 @Z@ INDI', '1 NAME Sól /Solo/',
  '0 @F1@ FAM', '1 HUSB @A@', '1 CHIL @B@', '1 CHIL @C@', '1 CHIL @MISSING@',
  '0 @F2@ FAM', '1 HUSB @D@', '1 CHIL @E@',
  '0 @S@ SOUR', '1 TITL Test archive', '0 TRLR',
].join('\n');

export const cycle = [
  '0 HEAD', '1 GEDC', '2 VERS 7.0',
  '0 @A@ INDI', '1 NAME Avery /Dune/',
  '0 @B@ INDI', '1 NAME Blair /Dune/',
  '0 @C@ INDI', '1 NAME Casey /Dune/',
  '0 @F1@ FAM', '1 HUSB @A@', '1 CHIL @B@', '1 CHIL @C@',
  '0 @F2@ FAM', '1 HUSB @B@', '1 CHIL @A@',
  '0 @F3@ FAM', '1 HUSB @C@', '1 CHIL @C@', '0 TRLR',
].join('\n');
