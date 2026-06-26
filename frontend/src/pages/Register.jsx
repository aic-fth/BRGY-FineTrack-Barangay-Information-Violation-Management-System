import { useEffect } from 'react';
import AuthPortal from '../components/AuthPortal';

export default function Register({ updateUser }) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return <AuthPortal initialView="register" updateUser={updateUser} />;
}
