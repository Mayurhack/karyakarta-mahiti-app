export const VARG_SHIKSHIT_OPTIONS = [
  'કોઈ વર્ગ નથી થયો',
  'પ્રારંભિક વર્ગ',
  'પ્રાથમિક વર્ગ',
  'સંઘ શિક્ષા વર્ગ',
  'ક.વ.વ.-૧',
  'ક.વ.વ.-૨'
];

export const GANVESH_OPTIONS = ['પૂર્ણ', 'અપૂર્ણ'];

export const BLOOD_GROUP_OPTIONS = [
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
  'માહિતી નથી'
];

export const DEFAULT_COLUMNS = [
  {
    id: 'name',
    isBuiltin: true,
    labelGu: 'નામ',
    labelEn: 'Name',
    type: 'text',
    required: true,
    options: [],
    order: 1
  },
  {
    id: 'phone',
    isBuiltin: true,
    labelGu: 'ફોન નંબર',
    labelEn: 'Phone No.',
    type: 'text',
    required: true,
    options: [],
    order: 2
  },
  {
    id: 'address',
    isBuiltin: true,
    labelGu: 'સરનામું',
    labelEn: 'Address',
    type: 'textarea',
    required: true,
    options: [],
    order: 3
  },
  {
    id: 'studyOrWork',
    isBuiltin: true,
    labelGu: 'અભ્યાસ / વ્યવસાય',
    labelEn: 'Study / Work',
    type: 'text',
    required: true,
    options: [],
    order: 4
  },
  {
    id: 'javabdari',
    isBuiltin: true,
    labelGu: 'જવાબદારી',
    labelEn: 'Javabdari',
    type: 'text',
    required: true,
    options: [],
    order: 5
  },
  {
    id: 'vargShikshit',
    isBuiltin: true,
    labelGu: 'વર્ગ શિક્ષિત',
    labelEn: 'Varg Shikshit',
    type: 'dropdown',
    required: true,
    options: VARG_SHIKSHIT_OPTIONS,
    order: 6
  },
  {
    id: 'ganvesh',
    isBuiltin: true,
    labelGu: 'ગણવેશ',
    labelEn: 'Ganvesh',
    type: 'dropdown',
    required: true,
    options: GANVESH_OPTIONS,
    order: 7
  },
  {
    id: 'shakhaMilan',
    isBuiltin: true,
    labelGu: 'શાખા / સાપ્તાહિક મિલન',
    labelEn: 'Shakha / Saptahik Milan',
    type: 'text',
    required: true,
    options: [],
    order: 8
  },
  {
    id: 'vasti',
    isBuiltin: true,
    labelGu: 'વસ્તી',
    labelEn: 'Vasti',
    type: 'text',
    required: true,
    options: [],
    order: 9
  },
  {
    id: 'nagar',
    isBuiltin: true,
    labelGu: 'નગર',
    labelEn: 'Nagar',
    type: 'text',
    required: true,
    options: [],
    order: 10
  },
  {
    id: 'janamDinank',
    isBuiltin: true,
    labelGu: 'જન્મ દિનાંક',
    labelEn: 'Janam Dinank',
    type: 'date',
    required: true,
    options: [],
    order: 11
  },
  {
    id: 'bloodGroup',
    isBuiltin: true,
    labelGu: 'બ્લડ ગ્રુપ',
    labelEn: 'Blood Group',
    type: 'dropdown',
    required: true,
    options: BLOOD_GROUP_OPTIONS,
    order: 12
  }
];
