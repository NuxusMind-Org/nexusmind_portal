export const API_ENDPOINTS = {
  AUTH: {
    SUPER_ADMIN_LOGIN: '/auth/super-admin-login',
    BPM_LOGIN: '/auth/bpm-login',
    DOCTOR_LOGIN: '/auth/doctor-login',
    DOCTOR_PANEL_LOGIN: '/auth/doctor-panel-login',
    PATIENT_LOGIN: '/auth/login',
    CHANGE_PASSWORD: '/auth/change-password',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ADD_PATIENT: '/auth/add',
    ALL_USERS: '/auth',
    VALIDATE: '/auth/validate',
    LOGOUT: '/auth/logout',
    UPLOAD_REGISTRATION_IMAGE: '/auth/upload',
    PATIENT_BY_ID: (id: number | string) => `/auth/${id}`,
    PATIENT_MOOD: (patientId: number | string) => `/auth/${patientId}/mood`,
    REFRESH: '/auth/refresh',
  },
  XEBER: {
    BASE: '/xeber',
    BY_ID: (id: number | string) => `/xeber/${id}`,
    SEARCH: '/xeber/search',
    CATEGORY: (category: string) => `/xeber/category/${category}`,
    ADMIN_ALL: '/xeber/admin/all',
  },
  MEQALE: {
    BASE: '/meqale',
    BY_ID: (id: number | string) => `/meqale/${id}`,
    SEARCH: '/meqale/search',
    CATEGORY: (category: string) => `/meqale/category/${category}`,
    ADMIN_ALL: '/meqale/admin/all',
  },
  BLOG: {
    BASE: '/blog',
    BY_ID: (id: number | string) => `/blog/${id}`,
    SEARCH: '/blog/search',
    CATEGORY: (category: string) => `/blog/category/${category}`,
  },
  GALLERY: {
    BASE: '/gallery',
    BY_ID: (id: number | string) => `/gallery/${id}`,
  },
  TRAININGS: {
    BASE: '/trainings',
    BY_ID: (id: number | string) => `/trainings/${id}`,
    REGISTER: (id: number | string) => `/trainings/${id}/register`,
    TYPE_COUNTS: '/trainings/type-counts',
    POPULAR_TAGS: '/trainings/popular-tags',
    CALENDAR: '/trainings/calendar',
  },
  NEXUSMIND_ADMIN: {
    PATIENTS: '/nexusmind/patients',
    DOCTORS: '/nexusmind/doctors',
    DELETE_DOCTOR: (id: number | string) => `/nexusmind/doctors/${id}`,
  },
  BPM_ADMIN: {
    PATIENTS: '/bpm/patients',
    DOCTORS: '/bpm/doctors',
  },
  DOCTORS: {
    BASE: '/doctors',
    BY_ID: (id: number | string) => `/doctors/${id}`,
    REGISTER: '/doctors/register',
    ME_PATIENTS: '/doctors/me/patients',
    ALL_DOCTORS: '/doctors/doctors',
    // Date-based working ranges & batch working hours (GET ?from&to, POST WorkingHourRangeRequest, POST WorkingHoursBatchRequest)
    WORKING_HOURS_ME: '/doctors/me/working-hours',
    WORKING_HOURS_BATCH: '/doctors/me/working-hours/batch',
    WORKING_HOURS_RANGE: (rangeId: number | string) => `/doctors/me/working-hours/${rangeId}`,
    WORKING_HOURS_AVAILABLE: (doctorId: number | string) => `/doctors/${doctorId}/working-hours/available`,
    PRICES: (doctorId: number | string) => `/doctors/${doctorId}/prices`,
    PRICE_BY_ID: (doctorId: number | string, priceId: number | string) =>
      `/doctors/${doctorId}/prices/${priceId}`,
  },
  CALLS: {
    INVITE: (appointmentId: number | string) => `/api/calls/${appointmentId}/invite`,
    EXTEND: (appointmentId: number | string) => `/api/calls/${appointmentId}/extend`,
    JOIN: (inviteToken: string) => `/api/calls/join/${encodeURIComponent(inviteToken)}`,
  },
  PAYMENTS: {
    START: '/api/payments/start',
    CALLBACK: '/api/payments/callback',
  },
  PASSWORD_RESET: {
    FORGOT: '/api/auth/forgot-password',
    RESET: '/api/auth/reset-password',
  },
  PROFILE: {
    STATUS: '/profile/status',
    PASSWORD: '/auth/change-password', // Aliased to Swagger standard route
    NAME: '/profile/name',
    LANGUAGE: '/profile/language',
    EMAIL: '/profile/email',
    TWO_FACTOR: '/profile/2fa',
    PHOTO: '/profile/photo',
  },
  SITE_SETTINGS: {
    SCRIPTS: '/site-settings/scripts',
    ROBOTS: '/robots.txt',
    SITEMAP: '/sitemap.xml',
    LLMS: '/llms.txt',
  },
  OTP: {
    VERIFY: '/otp/verify',
  },
  ONBOARDING: {
    SUBMIT: '/onboarding/submit',
    STATUS: '/onboarding/status',
    ME: '/onboarding/me',
  },
  JOURNAL: {
    BASE: '/journal',
    SAVE_TODAY: '/journal',
    TODAY: '/journal/today',
    HISTORY: '/journal/history',
    BY_ID: (id: number | string) => `/journal/${id}`,
  },
  SEO: {
    SCRIPTS: '/site-settings/scripts',
    ROBOTS: '/robots.txt',
    SITEMAP: '/sitemap.xml',
    LLMS: '/llms.txt',
  },
  APPOINTMENTS: {
    BASE: '/appointments',
    BY_ID: (id: number | string) => `/appointments/${id}`,
    STATUS: (id: number | string) => `/appointments/${id}/status`,
    CANCEL: (id: number | string) => `/appointments/${id}/cancel`,
    NOTES: (id: number | string) => `/appointments/${id}/notes`,
    JOIN_TOKEN: (id: number | string) => `/appointments/${id}/join-token`,
    PROFILE_IMAGE: '/appointments/doctors/me/profile-image',
    COMPARE_FACE: '/appointments/compare-face',
    STATS: '/appointments/stats',
    DOCTOR_STATS: '/appointments/doctor/stats',
  },
  CHAT: {
    MESSAGES: (appointmentId: number | string) => `/chat/${appointmentId}/messages`,
  },
  NOTIFICATIONS: {
    EMAIL: '/api/notifications/email',
    TEMPLATES: '/api/notifications/templates',
  },
  SEARCH: {
    JOURNAL: '/search/journal',
    DOCTORS: '/search/doctors',
    CONTENT: '/search/content',
  },
  WEBHOOKS: {
    LIVEKIT: '/api/webhooks/livekit',
  },
  UPLOAD: {
    BASE: '/upload',
    BY_FILENAME: (filename: string) => `/upload/${filename}`,
  },
  IMAGES: {
    BY_OWNER: (ownerType: string, ownerId: number | string) => `/images/${ownerType}/${ownerId}`,
    BY_ID: (imageId: number | string) => `/images/${imageId}`,
  },
} as const


