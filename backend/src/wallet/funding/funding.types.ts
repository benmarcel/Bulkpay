export interface FundingInput {
    email: string;
    amount: number;
    reference: string;
    metadata?: Record<string, any>; // Optional metadata for additional information
}
export interface InitializePaystackResponse {
  status: boolean;
  message: string;
  data: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}