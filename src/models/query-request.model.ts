export interface QueryRequest {
  question: string;
}

export interface QueryResponse {
  answer: string;
  metadata?: {
    duration: number;
    cached: boolean;
  };
}
