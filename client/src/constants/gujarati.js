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

export const EMPTY_MEMBER = {
  name: '',
  address: '',
  studyOrWork: '',
  phone: '',
  javabdari: '',
  vargShikshit: 'કોઈ વર્ગ નથી થયો',
  ganvesh: 'અપૂર્ણ',
  shakhaMilan: '',
  vasti: '',
  nagar: '',
  janamDinank: '',
  bloodGroup: 'માહિતી નથી'
};

export function formatGujaratiDate(isoDate) {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
