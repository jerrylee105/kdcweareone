export interface ClassroomBubble {
  id: string;
  speaker: string;
  quote: string;
  tone: 'funny' | 'curious' | 'heartwarming';
}

export const CLASSROOM_BUBBLES: ClassroomBubble[] = [
  {
    id: 'bubble-01',
    speaker: 'Bạn nhỏ bàn đầu',
    quote:
      'Thầy ơi, con hỏi AI bài toán khó mà nó khen con hỏi hay quá, vậy là nó cũng không biết giải đúng không thầy?',
    tone: 'funny',
  },
  {
    id: 'bubble-02',
    speaker: 'Cô bé giơ tay nhanh nhất',
    quote:
      'Cô ơi, ban đêm mình đi ngủ hết rồi thì máy tính chứa AI có được tắt đèn nghỉ ngơi giống tụi con không ạ?',
    tone: 'curious',
  },
  {
    id: 'bubble-03',
    speaker: 'Cả nhóm máy tính bảng số 2',
    quote:
      'Cô áo cam ơi, tuần sau cô nhớ quay lại lớp con nha, tụi con vẽ sẵn thiệp 20/11 cất trong cặp rồi đó!',
    tone: 'heartwarming',
  },
  {
    id: 'bubble-04',
    speaker: 'Cậu bạn mê vẽ bằng AI',
    quote:
      'Thầy nhìn nè, con gõ câu lệnh vẽ con mèo đang học bài mà nó vẽ con mèo có tới sáu ngón chân luôn!',
    tone: 'funny',
  },
  {
    id: 'bubble-05',
    speaker: 'Học sinh khối THCS',
    quote:
      'Nếu ai cũng dùng một câu lệnh giống hệt nhau để hỏi AI thì làm sao bài làm của mình khác bạn được hả cô?',
    tone: 'curious',
  },
  {
    id: 'bubble-06',
    speaker: 'Bạn nhỏ vừa xong bài thực hành',
    quote:
      'Lúc đầu con sợ bấm nhầm là hư máy tính bảng, nhưng nhờ thầy chỉ từng bước nên giờ con tự làm được hết trơn rồi.',
    tone: 'heartwarming',
  },
  {
    id: 'bubble-07',
    speaker: 'Nhóm bạn cuối lớp',
    quote:
      'Cô ơi, cái máy tính bảng có logo cam giống màu áo của cô luôn kìa, nhìn phát biết ngay đồ của lớp mình!',
    tone: 'funny',
  },
  {
    id: 'bubble-08',
    speaker: 'Tổ trưởng bàn giữa',
    quote:
      'Tụi con chia nhau một bạn nghĩ ý tưởng, một bạn gõ chữ, một bạn kiểm tra lỗi sai, làm chung vui hơn làm một mình nhiều lắm.',
    tone: 'heartwarming',
  },
];
