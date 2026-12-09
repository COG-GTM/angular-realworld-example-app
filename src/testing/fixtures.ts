import { Article } from '../app/features/article/models/article.model';
import { Comment } from '../app/features/article/models/comment.model';
import { Profile } from '../app/features/profile/models/profile.model';
import { User } from '../app/core/auth/user.model';

export const mockProfile: Profile = {
  username: 'jake',
  bio: 'I work at statefarm',
  image: 'https://example.com/jake.png',
  following: false,
};

export const mockUser: User = {
  email: 'jake@example.com',
  token: 'jwt.token.here',
  username: 'jake',
  bio: 'I work at statefarm',
  image: null,
};

export const mockArticle: Article = {
  slug: 'how-to-train-your-dragon',
  title: 'How to train your dragon',
  description: 'Ever wonder how?',
  body: 'It takes a **Jacobian**',
  tagList: ['dragons', 'training'],
  createdAt: '2016-02-18T03:22:56.637Z',
  updatedAt: '2016-02-18T03:48:35.824Z',
  favorited: false,
  favoritesCount: 3,
  author: mockProfile,
};

export const mockComment: Comment = {
  id: '1',
  body: 'It takes a Jacobian',
  createdAt: '2016-02-18T03:22:56.637Z',
  author: mockProfile,
};
