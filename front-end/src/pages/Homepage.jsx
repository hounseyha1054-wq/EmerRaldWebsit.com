import Hero from '../Components/Hero';
import About from '../Components/About';
import Menu from '../Components/Menu';
import ReservationForm from '../Components/ReservationForm';

const Homepage = ({ onAuthRequired }) => {
  return (
    <main className="bg-zinc-950">
      <Hero />
      <About />
      <Menu onAuthRequired={onAuthRequired} />
      <ReservationForm onAuthRequired={onAuthRequired} />
    </main>
  );
};

export default Homepage;
