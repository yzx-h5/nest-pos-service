export interface CreateCollectRequest {
  pid: string;
}

export interface AddUidToCollectRequest {
  uid: string;
  pid: string;
}

export interface UpdateCollectRequest {
  pid: string;
  uid: string;
}

export interface FindCollectByPidRequest {
  pid: string;
}

