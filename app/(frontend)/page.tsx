import Header from "../components/layout/header/Header";
import Footer from "../components/layout/footer/Footer";
import Hero from "../components/home/hero/Hero";
import Services from "../components/home/services/Services";
import SurgeryHighlight from "../components/home/surgery/SurgeryHighlight";
import ShowcaseSections from "../components/home/showcase/ShowcaseSections";
import { getHomePage, getProjects, getResults, getReviews, getServiceCategories, getSpecialists, mediaUrl } from "../lib/site-content";

export const dynamic = "force-dynamic";
export default async function Home() {
  const [content, categories, specialists, projects, results, reviews] = await Promise.all([
    getHomePage(), getServiceCategories(), getSpecialists(), getProjects(), getResults("home"), getReviews(),
  ]);
  return (
    <main id="top" className="home-page">
      <Header />
      <Hero content={content} />
      <Services categories={categories} intro={content.servicesIntro || ""} />
      <SurgeryHighlight content={content} />
      <ShowcaseSections content={content} specialists={specialists} projects={projects} results={results} reviews={reviews} workImage={mediaUrl(content.workImage)} />
      <Footer />
    </main>
  );
}
