export interface OrgDbRespoonse {
  id: string;
  businessName: string;
  adminName: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrgResgisterInput {
  businessName: string;
  adminName: string;
  email: string;
  phoneNumber: string;
  password: string;
}

export interface OrgLoginInput {
  email: string;
  password: string;
}

export interface OrgRegisterOrLoginResponse {
  message: string;
  data: {
    id: string;
    businessName: string;
    adminName: string;
    email: string;
    phoneNumber: string;
    createdAt: Date;
    updatedAt: Date;
  };
  wallet: {
    balance: string;
    currency: string;
  };
}