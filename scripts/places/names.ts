/** Spellings of the 1999 Constitution (First Schedule) or of the LGA's own later law, where the border file differs. */
export const LGA_NAMES: Record<string, string> = {
  'Abia/Obi Nwga': 'Obi Ngwa',
  'Federal Capital Territory/Municipal Area Council': 'Abuja Municipal',
  'Edo/Iguegben': 'Igueben',
  'Imo/Mbatoli': 'Mbaitoli',
  'Kano/Garun Malam': 'Garun Mallam',
  'Kebbi/Bagudu': 'Bagudo',
  'Rivers/Emuoha': 'Emohua',
  'Osun/Ayedade': 'Ayedaade',
  'Zamfara/Birnin Magaji-Kiyaw': 'Birnin Magaji',
  'Bayelsa/Yenegoa': 'Yenagoa',
  'Lagos/Eti Osa': 'Eti-Osa',
  'Lagos/Ifako/Ijaye': 'Ifako-Ijaiye',
  'Lagos/Ajeromi/Ifelodun': 'Ajeromi-Ifelodun',
  'Rivers/Port-Harcourt': 'Port Harcourt',
  'Ogun/Ado Odo/Ota': 'Ado-Odo/Ota',
  'Enugu/Igbo-Eze-South': 'Igbo-Eze South',
  'Enugu/Oji-River': 'Oji River',
  'Abia/Isiala-Ngwa North': 'Isiala Ngwa North',
  'Abia/Isiala-Ngwa South': 'Isiala Ngwa South',
  'Kebbi/Wasagu-Danko': 'Danko/Wasagu',
  'Kebbi/Koko-Besse': 'Koko/Besse',
}

/** Names people also type. */
export const LGA_OTHER_NAMES: Record<string, string[]> = {
  'fct/abuja-municipal': ['AMAC', 'Abuja', 'Municipal Area Council'],
  'lagos/eti-osa': ['Lekki', 'Victoria Island', 'Ikoyi'],
  'lagos/lagos-mainland': ['Yaba', 'Ebute Metta'],
  'lagos/amuwo-odofin': ['Festac'],
  'rivers/port-harcourt': ['PH', 'Port Harcourt City', 'PHC'],
  'rivers/obio-akpor': ['Obio Akpor'],
  'ogun/yewa-north': ['Egbado North'],
  'ogun/yewa-south': ['Egbado South'],
  'ekiti/gbonyin': ['Aiyekire'],
  'osun/ayedaade': ['Aiyedade', 'Ayedade'],
  'osun/ayedire': ['Aiyedire'],
  'zamfara/birnin-magaji': ['Birnin Magaji Kiyaw'],
  'imo/onuimo': ['Unuimo'],
  'niger/munya': ['Muya'],
  'ogun/shagamu': ['Sagamu'],
  'bayelsa/yenagoa': ['Yenegoa'],
}

/** ISO 3166-2:NG */
export const STATE_CODES: Record<string, string> = {
  Abia: 'AB', Adamawa: 'AD', 'Akwa Ibom': 'AK', Anambra: 'AN', Bauchi: 'BA', Bayelsa: 'BY', Benue: 'BE', Borno: 'BO',
  'Cross River': 'CR', Delta: 'DE', Ebonyi: 'EB', Edo: 'ED', Ekiti: 'EK', Enugu: 'EN', 'Federal Capital Territory': 'FC',
  Gombe: 'GO', Imo: 'IM', Jigawa: 'JI', Kaduna: 'KD', Kano: 'KN', Katsina: 'KT', Kebbi: 'KE', Kogi: 'KO', Kwara: 'KW',
  Lagos: 'LA', Nasarawa: 'NA', Niger: 'NI', Ogun: 'OG', Ondo: 'ON', Osun: 'OS', Oyo: 'OY', Plateau: 'PL', Rivers: 'RI',
  Sokoto: 'SO', Taraba: 'TA', Yobe: 'YO', Zamfara: 'ZA',
}
